"use client";

import { useState, useRef, useEffect } from "react";
import { useProjectStore } from "@/store/useProjectStore";
import { useToastStore } from "@/components/ui/Toast";
import { Source } from "@/lib/types";

interface ChatInputProps {
  onSubmit: (prompt: string) => void;
  isGenerating: boolean;
}

export function ChatInput({ onSubmit, isGenerating }: ChatInputProps) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeSlideId = useProjectStore((s) => s.activeSlideId);
  const addLocalSource = useProjectStore((s) => s.addLocalSource);
  const selectedElement = useProjectStore((s) => s.selectedElement);
  const setSelectedElement = useProjectStore((s) => s.setSelectedElement);
  const showToast = useToastStore((s) => s.show);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [text]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    if (!text.trim() || isGenerating) return;
    
    let finalPrompt = text.trim();
    if (selectedElement && selectedElement.dataId !== "unknown") {
      finalPrompt = `User is focusing on the element with data-id="${selectedElement.dataId}" (${selectedElement.tag}).\n${finalPrompt}`;
      setSelectedElement(null);
    }
    
    onSubmit(finalPrompt);
    setText("");
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      const isImage = file.type.startsWith("image/");
      const isText = file.type === "text/plain" || file.name.endsWith(".md");

      if (!isImage && !isText) {
        showToast("Підтримуються лише .txt, .md, .png, .jpg", "error");
        continue;
      }

      const limit = isImage ? 3 * 1024 * 1024 : 1 * 1024 * 1024;
      if (file.size > limit) {
        showToast(
          isImage
            ? "Файл занадто великий. Максимум 3 МБ для фото."
            : "Файл занадто великий. Максимум 1 МБ для тексту.",
          "error"
        );
        continue;
      }

      const id = crypto.randomUUID();
      if (isText) {
        const content = await file.text();
        addLocalSource(activeSlideId, { id, type: "text", name: file.name, content, enabled: true });
      } else {
        const reader = new FileReader();
        reader.onload = (rev) => {
          const base64 = rev.target?.result as string;
          addLocalSource(activeSlideId, { id, type: "image", name: file.name, content: base64, enabled: true });
        };
        reader.readAsDataURL(file);
      }
      showToast(`Додано джерело: ${file.name}`, "info");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {selectedElement && (
        <div className="flex items-center self-start gap-2 bg-[#6fc2ff] text-[#383838] px-2 py-1 rounded text-xs font-bold shadow-[-2px_2px_0px_0px_#383838] border-[1.5px] border-[#383838]">
          <span>Виділено: {selectedElement.tag}</span>
          <button onClick={() => setSelectedElement(null)} className="opacity-60 hover:opacity-100">✕</button>
        </div>
      )}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        style={{
          border: "1.5px solid var(--color-charcoal-ink, #383838)",
          borderRadius: 2,
          padding: 8,
          background: "var(--color-frost-white, #ffffff)",
          boxShadow: "-4px 4px 0px 0px var(--color-charcoal-ink, #383838)",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isGenerating ? "Генерація..." : "Введіть промпт або перетягніть файл…"}
          disabled={isGenerating}
          style={{
            width: "100%",
            minHeight: 40,
            maxHeight: 120,
            background: "transparent",
            border: "none",
            resize: "none",
            outline: "none",
            color: "var(--color-charcoal-ink, #383838)",
            fontFamily: "Inter, sans-serif",
            fontSize: 14,
            lineHeight: 1.4,
          }}
        />
        <div className="flex justify-between items-center">
          <div className="text-[10px] text-gray-400 font-mono">
            DRAG & DROP READY
          </div>
          <button
            onClick={handleSubmit}
            disabled={!text.trim() || isGenerating}
            style={{
              background: !text.trim() || isGenerating ? "var(--color-chalk-gray, #f8f8f7)" : "var(--color-sky-crayon, #6fc2ff)",
              border: "1.5px solid var(--color-charcoal-ink, #383838)",
              borderRadius: 2,
              padding: "6px 12px",
              color: "var(--color-charcoal-ink, #383838)",
              fontWeight: "bold",
              cursor: !text.trim() || isGenerating ? "not-allowed" : "pointer",
              fontSize: 13,
              transition: "all 0.1s ease-out",
            }}
          >
            {isGenerating ? "..." : "Надіслати"}
          </button>
        </div>
      </div>
    </div>
  );
}
