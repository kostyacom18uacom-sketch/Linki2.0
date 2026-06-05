import { GoogleGenAI, Type } from "@google/genai";
import { MODEL_TEXT } from "./models";
import { SYSTEM_PROMPT } from "./systemPrompt";
import { Source } from "./types";
import { IMAGE_PLACEHOLDER_BASE64 } from "./placeholder";

export interface GeneratePayload {
  prompt: string;
  format: string;
  slide1Html?: string;
  globalSources?: Source[];
  localSources?: Source[];
}

export function assembleGeneratePayload(payload: GeneratePayload) {
  let textPrompt = `Format requested: ${payload.format}\n\n`;

  // 1. Global Sources (Text/Links)
  if (payload.globalSources?.length) {
    textPrompt += "--- GLOBAL PROJECT SOURCES ---\n";
    payload.globalSources.forEach((src) => {
      if (src.enabled && src.type !== "image" && src.content) {
        textPrompt += `Source [${src.name}]:\n${src.content}\n\n`;
      }
    });
  }

  // 2. Local Sources (Text/Links)
  if (payload.localSources?.length) {
    textPrompt += "--- LOCAL SLIDE SOURCES ---\n";
    payload.localSources.forEach((src) => {
      if (src.enabled && src.type !== "image" && src.content) {
        textPrompt += `Source [${src.name}]:\n${src.content}\n\n`;
      }
    });
  }

  // 3. Slide 1 Context
  if (payload.slide1Html) {
    textPrompt += `This is the template/HTML of Slide 1 of the presentation:
\`\`\`html
${payload.slide1Html}
\`\`\`
Ensure you inherit its layout structure, color schemes, font spacing, and grids to make this slide visually consistent.\n\n`;
  }

  textPrompt += `User Prompt:\n${payload.prompt}`;

  // 4. Multimodal parts (Images)
  const imageParts: any[] = [];
  const allSources = [...(payload.globalSources || []), ...(payload.localSources || [])];
  
  allSources.forEach((src) => {
    if (src.enabled && src.type === "image" && src.content) {
      const base64Data = src.content.split(",")[1];
      const mimeType = src.content.split(";")[0].split(":")[1];
      if (base64Data && mimeType) {
        imageParts.push({
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        });
      }
    }
  });

  return { textPrompt, imageParts };
}

export function getGenAIClient(apiKey: string) {
  return new GoogleGenAI({ apiKey });
}

export async function* generateContentStream(apiKey: string, payload: GeneratePayload, reqUrlBase: string): AsyncGenerator<{text?: string}> {
  const ai = getGenAIClient(apiKey);
  const { textPrompt, imageParts } = assembleGeneratePayload(payload);

  const contents: any[] = [
    {
      role: "user",
      parts: [
        { text: textPrompt },
        ...imageParts,
      ],
    },
  ];

  const tools: any[] = [{
    functionDeclarations: [
      {
        name: "generate_image",
        description: "Generates an image based on a prompt and returns its base64 string. Use this when the user asks for an image, photo, background, or if the design requires one.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            prompt: {
              type: Type.STRING,
              description: "A highly descriptive English prompt for the image generation model."
            }
          },
          required: ["prompt"]
        }
      }
    ]
  }];

  let responseStream = await ai.models.generateContentStream({
    model: MODEL_TEXT,
    contents,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      tools: tools,
    }
  });

  for await (const chunk of responseStream) {
    if (chunk.functionCalls && chunk.functionCalls.length > 0) {
      const call = chunk.functionCalls[0];
      if (call.name === "generate_image") {
        const promptArgs = call.args as { prompt: string };
        let base64Result = IMAGE_PLACEHOLDER_BASE64;
        
        try {
          // Attempt to call our own generate-image API endpoint
          const apiUrl = new URL("/api/generate-image", reqUrlBase).toString();
          const res = await fetch(apiUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-gemini-api-key": apiKey
            },
            body: JSON.stringify({ prompt: promptArgs.prompt })
          });
          
          if (res.ok) {
            const data = await res.json();
            base64Result = data.base64;
          } else {
             console.warn("Failed to generate image via API, using placeholder.");
          }
        } catch (e) {
          console.warn("Error calling generate-image API, using placeholder:", e);
        }

        // Add the model's function call to history
        contents.push({
          role: "model",
          parts: [{ functionCall: call }]
        });

        // Add our function response to history
        contents.push({
          role: "user", // According to genai docs, function responses are often user role with functionResponse part
          parts: [{
            functionResponse: {
              name: call.name,
              response: { base64: base64Result }
            }
          }]
        });

        // Restart stream with updated history
        const nextStream = await ai.models.generateContentStream({
          model: MODEL_TEXT,
          contents,
          config: {
            systemInstruction: SYSTEM_PROMPT,
            tools: tools,
          }
        });

        for await (const nextChunk of nextStream) {
          if (nextChunk.text) {
            yield { text: nextChunk.text };
          }
        }
        return; // End the original generator since we handled the continuation
      }
    }

    if (chunk.text) {
      yield { text: chunk.text };
    }
  }
}
