"use client";

// Left panel: tabs for Chat and Sources.
// Phase 3 fills Chat with real messages; Phase 4 will fill Sources.

import { useState } from "react";
import { useProjectStore } from "@/store/useProjectStore";
import { SettingsModal } from "@/components/ui/SettingsModal";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { SourcesPanel } from "@/components/sources/SourcesPanel";

type LeftTab = "chat" | "sources";

export function LeftPanel() {
  const [tab, setTab] = useState<LeftTab>("chat");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const slide = useProjectStore((s) =>
    s.slides.find((sl) => sl.slideId === s.activeSlideId),
  );

  return (
    <div className="flex h-full flex-col relative">
      <div
        className="flex items-center justify-between"
        style={{ borderBottom: "1.5px solid var(--color-charcoal-ink, #383838)" }}
      >
        <div className="flex flex-1">
          <TabButton active={tab === "chat"} onClick={() => setTab("chat")}>
            Чат
          </TabButton>
          <TabButton active={tab === "sources"} onClick={() => setTab("sources")}>
            Джерела
          </TabButton>
        </div>
        <button
          onClick={() => setIsSettingsOpen(true)}
          title="Налаштування API"
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "8px 16px",
            color: "var(--color-charcoal-ink, #383838)",
            fontWeight: "bold",
          }}
        >
          ⚙️
        </button>
      </div>
      <div className="flex-1 overflow-auto p-4 text-sm flex flex-col">
        {tab === "chat" ? (
          <ChatPanel onOpenSettings={() => setIsSettingsOpen(true)} />
        ) : (
          <SourcesPanel />
        )}
        {slide && (
          <p className="mt-4 text-xs" style={{ color: "var(--color-pencil-gray, #a1a1a1)" }}>
            Активний слайд: №{slide.slideId}, формат {slide.format}
          </p>
        )}
      </div>

      {isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="flex-1 px-3 py-2 text-sm"
      style={{
        background: active ? "var(--color-charcoal-ink, #383838)" : "transparent",
        color: active ? "var(--color-frost-white, #ffffff)" : "var(--color-charcoal-ink, #383838)",
        fontWeight: 700,
        letterSpacing: "0.02em",
        border: "none",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

function SourcesStub() {
  const globalSources = useProjectStore((s) => s.globalSources);
  return (
    <div className="flex h-full flex-col gap-3">
      <p style={{ color: "var(--color-pencil-gray, #a1a1a1)" }}>
        Тут будуть глобальні джерела проєкту. Логіка — у Фазі 4.
      </p>
      <div className="flex flex-col gap-2">
        {globalSources.length === 0 ? (
          <p style={{ color: "var(--color-pencil-gray, #a1a1a1)", fontSize: 12 }}>
            Поки що джерел немає.
          </p>
        ) : (
          globalSources.map((src) => (
            <div
              key={src.id}
              className="flex items-center justify-between"
              style={{ border: "1.5px solid var(--color-charcoal-ink, #383838)", padding: 8, borderRadius: 2 }}
            >
              <span>{src.name}</span>
              <span style={{ color: "var(--color-pencil-gray, #a1a1a1)", fontSize: 12 }}>{src.type}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
