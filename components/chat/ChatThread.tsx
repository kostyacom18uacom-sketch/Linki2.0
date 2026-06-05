"use client";

import { type ChatMessage } from "@/lib/types";

interface ChatThreadProps {
  messages: ChatMessage[];
  activeSlideId: number;
  isGenerating: boolean;
  streamedComment: string;
}

export function ChatThread({ messages, activeSlideId, isGenerating, streamedComment }: ChatThreadProps) {
  // We use column-reverse in parent, so we need to render messages in reverse order
  // or flex-col with auto-scroll. Since parent is column-reverse, we should render normally,
  // but parent will put them at the bottom. Wait, column-reverse reverses visually. Let's just use regular flex-col here
  // and handle scroll if needed. Ah, the parent has column-reverse. So the first child is at bottom.
  // Actually, better to just map messages and have the parent flex-col-reverse with reversed array.
  // Let's render messages normally, but reverse the array to fit the parent.

  return (
    <div className="flex flex-col gap-4">
      {/* Helper Toast for Slide 2+ */}
      {activeSlideId > 1 && messages.length === 0 && (
        <div
          style={{
            background: "var(--color-notebook-pale, #f9fbe7)",
            padding: "12px 16px",
            borderRadius: 2,
            border: "1.5px solid var(--color-charcoal-ink, #383838)",
            boxShadow: "-4px 4px 0px 0px var(--color-charcoal-ink, #383838)",
            color: "var(--color-charcoal-ink, #383838)",
            fontSize: 12,
            fontFamily: "Space Mono, monospace",
            marginTop: 8,
          }}
        >
          Це тред для Слайда {activeSlideId}. Я пам&apos;ятаю стиль першого слайда та глобальні джерела. Напишіть промпт для нового екрана.
        </div>
      )}

      {/* Slide 1 Helper if empty */}
      {activeSlideId === 1 && messages.length === 0 && (
        <div
          style={{
            color: "var(--color-pencil-gray, #a1a1a1)",
            fontSize: 12,
            textAlign: "center",
            marginTop: 40,
            fontFamily: "Space Mono, monospace",
          }}
        >
          Тут буде ваш банер. Напишіть перший промпт у чаті зліва або просто перетягніть сюди файл. Почнемо з цього.
        </div>
      )}

      {messages.map((m) => (
        <MessageBubble key={m.id} role={m.role} text={m.text} />
      ))}

      {isGenerating && (
        <MessageBubble role="model" text={streamedComment || "..."} isStreaming />
      )}
    </div>
  );
}

function MessageBubble({ role, text, isStreaming }: { role: "user" | "model"; text: string; isStreaming?: boolean }) {
  const isUser = role === "user";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        width: "100%",
      }}
    >
      <div
        style={{
          maxWidth: "85%",
          padding: "12px 16px",
          borderRadius: 2,
          border: "1.5px solid var(--color-charcoal-ink, #383838)",
          background: isUser ? "var(--color-sky-crayon, #6fc2ff)" : "var(--color-frost-white, #ffffff)",
          color: "var(--color-charcoal-ink, #383838)",
          boxShadow: "-4px 4px 0px 0px var(--color-charcoal-ink, #383838)",
          fontSize: 13,
          lineHeight: 1.4,
          wordBreak: "break-word",
          position: "relative",
          opacity: isStreaming ? 0.7 : 1,
        }}
      >
        <span style={{ whiteSpace: "pre-wrap" }}>{text}</span>
        {isStreaming && (
          <span className="ml-1 animate-pulse" style={{ display: "inline-block" }}>
            ▋
          </span>
        )}
      </div>
    </div>
  );
}
