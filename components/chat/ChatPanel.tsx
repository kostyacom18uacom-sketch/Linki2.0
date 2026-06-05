"use client";

import { useState, useRef, useEffect } from "react";
import { useProjectStore } from "@/store/useProjectStore";
import { useHistoryStore } from "@/store/useHistoryStore";
import { useToastStore } from "@/components/ui/Toast";
import { ChatThread } from "./ChatThread";
import { ChatInput } from "./ChatInput";

interface ChatPanelProps {
  onOpenSettings: () => void;
}

export function ChatPanel({ onOpenSettings }: ChatPanelProps) {
  const activeSlideId = useProjectStore((s) => s.activeSlideId);
  const slide = useProjectStore((s) =>
    s.slides.find((sl) => sl.slideId === activeSlideId)
  );
  const settings = useProjectStore((s) => s.settings);
  const appendChatMessage = useProjectStore((s) => s.appendChatMessage);
  const setHtmlCode = useProjectStore((s) => s.setHtmlCode);
  const push = useHistoryStore((s) => s.push);
  const showToast = useToastStore((s) => s.show);

  const slide1 = useProjectStore((s) => s.slides.find((sl) => sl.slideId === 1));

  const [isGenerating, setIsGenerating] = useState(false);
  const [streamedComment, setStreamedComment] = useState("");

  const handleGenerate = async (prompt: string) => {
    if (!settings.geminiApiKey) {
      showToast("Відсутній ключ API. Відкрийте налаштування.", "error");
      onOpenSettings();
      return;
    }

    if (!slide) return;

    setIsGenerating(true);
    setStreamedComment("");

    // Add user message
    appendChatMessage(activeSlideId, {
      id: crypto.randomUUID(),
      role: "user",
      text: prompt,
      createdAt: Date.now(),
    });

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gemini-api-key": settings.geminiApiKey,
        },
        body: JSON.stringify({
          prompt,
          format: slide.format,
          slide1Html: activeSlideId !== 1 && slide1 ? slide1.htmlCode : undefined,
          globalSources: useProjectStore.getState().globalSources,
          localSources: slide.localSources,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Generation failed");
      }

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";
      let lastCodeText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        fullResponse += chunk;

        // Extract comment and HTML block
        let commentText = "";
        let codeText = "";

        const completeMatch = fullResponse.match(/\`\`\`html([\s\S]*?)\`\`\`/);
        if (completeMatch) {
          codeText = completeMatch[1];
          commentText = fullResponse.replace(/\`\`\`html[\s\S]*?\`\`\`/, "").trim();
        } else {
          const startIndex = fullResponse.indexOf("\`\`\`html");
          if (startIndex !== -1) {
            commentText = fullResponse.substring(0, startIndex).trim();
            codeText = fullResponse.substring(startIndex + 7);
          } else {
            commentText = fullResponse.trim();
          }
        }

        setStreamedComment(commentText);

        if (codeText && codeText !== lastCodeText) {
          setHtmlCode(codeText);
          lastCodeText = codeText;
        }
      }

      // Add final model message to history if there is any comment
      if (streamedComment || fullResponse.replace(/\`\`\`html[\s\S]*?\`\`\`/, "").trim()) {
        const finalComment = fullResponse.replace(/\`\`\`html[\s\S]*?\`\`\`/, "").trim();
        appendChatMessage(activeSlideId, {
          id: crypto.randomUUID(),
          role: "model",
          text: finalComment || "Готово.",
          createdAt: Date.now(),
        });
      } else {
        appendChatMessage(activeSlideId, {
          id: crypto.randomUUID(),
          role: "model",
          text: "HTML згенеровано.",
          createdAt: Date.now(),
        });
      }

      // Push final HTML to history
      if (lastCodeText) {
        push(activeSlideId, lastCodeText);
      }
    } catch (err: any) {
      showToast("Помилка генерації: " + err.message, "error");
      // fallback message
      appendChatMessage(activeSlideId, {
        id: crypto.randomUUID(),
        role: "model",
        text: "Виникла помилка. Спробуйте ще раз.",
        createdAt: Date.now(),
      });
    } finally {
      setIsGenerating(false);
      setStreamedComment("");
    }
  };

  return (
    <div className="flex h-full flex-col relative">
      <div className="flex-1 overflow-auto p-2" style={{ display: "flex", flexDirection: "column-reverse" }}>
        <ChatThread
          messages={slide?.chatHistory || []}
          activeSlideId={activeSlideId}
          isGenerating={isGenerating}
          streamedComment={streamedComment}
        />
      </div>
      <div className="mt-4 shrink-0">
        <ChatInput onSubmit={handleGenerate} isGenerating={isGenerating} />
      </div>
    </div>
  );
}
