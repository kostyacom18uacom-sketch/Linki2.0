import { NextRequest, NextResponse } from "next/server";
import { getGenAIClient } from "@/lib/gemini";
import { MODEL_IMAGE } from "@/lib/models";
import { IMAGE_PLACEHOLDER_BASE64 } from "@/lib/placeholder";

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json();
    const apiKey = req.headers.get("x-gemini-api-key");

    if (!apiKey) {
      return NextResponse.json({ error: "Missing Gemini API Key" }, { status: 401 });
    }

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const ai = getGenAIClient(apiKey);
    
    try {
      const response = await ai.models.generateImages({
        model: MODEL_IMAGE,
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: "image/jpeg",
        }
      });
      
      const base64Image = response.generatedImages?.[0]?.image?.imageBytes;
      if (base64Image) {
        return NextResponse.json({ 
          base64: `data:image/jpeg;base64,${base64Image}`,
          prompt 
        });
      }
    } catch (e: any) {
      console.warn("Image generation failed, using placeholder:", e.message);
    }

    // Fallback to placeholder if billing is not enabled or generation fails
    return NextResponse.json({ 
      base64: IMAGE_PLACEHOLDER_BASE64,
      prompt,
      isPlaceholder: true
    });
    
  } catch (error: any) {
    console.error("Generate Image API Error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
