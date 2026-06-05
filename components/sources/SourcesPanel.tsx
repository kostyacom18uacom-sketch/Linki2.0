"use client";

import { useProjectStore } from "@/store/useProjectStore";
import { Source } from "@/lib/types";
import { useToastStore } from "@/components/ui/Toast";
import { useState } from "react";

export function SourcesPanel() {
  const globalSources = useProjectStore((s) => s.globalSources);
  const activeSlideId = useProjectStore((s) => s.activeSlideId);
  const activeSlide = useProjectStore((s) =>
    s.slides.find((sl) => sl.slideId === activeSlideId)
  );
  const localSources = activeSlide?.localSources || [];

  const [isGlobalExpanded, setIsGlobalExpanded] = useState(true);
  const [isLocalExpanded, setIsLocalExpanded] = useState(true);

  const addGlobalSource = useProjectStore((s) => s.addGlobalSource);
  const addLocalSource = useProjectStore((s) => s.addLocalSource);
  const toggleGlobal = useProjectStore((s) => s.toggleGlobalSource);
  const removeGlobal = useProjectStore((s) => s.removeGlobalSource);
  const toggleLocal = useProjectStore((s) => s.toggleLocalSource);
  const removeLocal = useProjectStore((s) => s.removeLocalSource);
  const showToast = useToastStore((s) => s.show);

  const handleFileDrop = async (e: React.DragEvent, scope: "global" | "local") => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      await processFile(file, scope);
    }
  };

  const processFile = async (file: File, scope: "global" | "local") => {
    const isImage = file.type.startsWith("image/");
    const isText = file.type === "text/plain" || file.name.endsWith(".md");

    if (!isImage && !isText) {
      showToast("Підтримуються лише .txt, .md, .png, .jpg", "error");
      return;
    }

    const limit = isImage ? 3 * 1024 * 1024 : 1 * 1024 * 1024;
    if (file.size > limit) {
      showToast(
        isImage
          ? "Файл занадто великий. Максимум 3 МБ для фото. Стисніть його перед завантаженням."
          : "Файл занадто великий. Максимум 1 МБ для тексту.",
        "error"
      );
      return;
    }

    const id = crypto.randomUUID();
    const name = file.name;

    if (isText) {
      const text = await file.text();
      const source: Source = { id, type: "text", name, content: text, enabled: true };
      if (scope === "global") addGlobalSource(source);
      else addLocalSource(activeSlideId, source);
    } else {
      const reader = new FileReader();
      reader.onload = (rev) => {
        const base64 = rev.target?.result as string;
        const source: Source = { id, type: "image", name, content: base64, enabled: true };
        if (scope === "global") addGlobalSource(source);
        else addLocalSource(activeSlideId, source);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddLink = async (scope: "global" | "local") => {
    const url = prompt("Введіть URL для зчитування:");
    if (!url) return;

    const id = crypto.randomUUID();
    const source: Source = { id, type: "link", name: url, content: "", enabled: true, status: "ok" };
    
    if (scope === "global") addGlobalSource(source);
    else addLocalSource(activeSlideId, source);

    try {
      const res = await fetch("/api/scrape-url", {
        method: "POST",
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const updatedSource = { ...source, content: data.text };
      // Note: We need a way to update source content in store. 
      // For now, let's re-add or we might need an updateSource action.
      // Let's assume remove + add for simplicity if no update action exists, 
      // but actually better to add an updateSource action to useProjectStore.
      // I'll add it in the next turn if needed, for now I'll just remove and re-add.
      if (scope === "global") {
        removeGlobal(id);
        addGlobalSource(updatedSource);
      } else {
        removeLocal(activeSlideId, id);
        addLocalSource(activeSlideId, updatedSource);
      }
    } catch (err: any) {
      showToast(err.message, "error");
      const errorSource = { ...source, status: "error" as const };
      if (scope === "global") {
        removeGlobal(id);
        addGlobalSource(errorSource);
      } else {
        removeLocal(activeSlideId, id);
        addLocalSource(activeSlideId, errorSource);
      }
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      <section className="flex flex-col gap-2">
        <button
          onClick={() => setIsGlobalExpanded(!isGlobalExpanded)}
          className="flex items-center justify-between w-full text-left font-bold text-xs uppercase tracking-wider opacity-60 hover:opacity-100 transition-opacity"
        >
          <span>Спільні джерела проекту</span>
          <span>{isGlobalExpanded ? "▼" : "▲"}</span>
        </button>
        {isGlobalExpanded && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleFileDrop(e, "global")}
            className="flex flex-col gap-2 min-h-[100px] p-2 border-2 border-dashed border-[var(--color-charcoal-ink)] rounded"
            style={{ borderColor: "rgba(56, 56, 56, 0.2)" }}
          >
            {globalSources.length === 0 ? (
              <EmptyPlaceholder onAddLink={() => handleAddLink("global")} />
            ) : (
              globalSources.map((s) => (
                <SourceItem
                  key={s.id}
                  source={s}
                  onToggle={() => toggleGlobal(s.id)}
                  onRemove={() => removeGlobal(s.id)}
                />
              ))
            )}
            {globalSources.length > 0 && <AddMore onAddLink={() => handleAddLink("global")} />}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <button
          onClick={() => setIsLocalExpanded(!isLocalExpanded)}
          className="flex items-center justify-between w-full text-left font-bold text-xs uppercase tracking-wider opacity-60 hover:opacity-100 transition-opacity"
        >
          <span>Локальні джерела слайда</span>
          <span>{isLocalExpanded ? "▼" : "▲"}</span>
        </button>
        {isLocalExpanded && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleFileDrop(e, "local")}
            className="flex flex-col gap-2 min-h-[100px] p-2 border-2 border-dashed border-[var(--color-charcoal-ink)] rounded"
            style={{ borderColor: "rgba(56, 56, 56, 0.2)" }}
          >
            {localSources.length === 0 ? (
              <EmptyPlaceholder onAddLink={() => handleAddLink("local")} />
            ) : (
              localSources.map((s) => (
                <SourceItem
                  key={s.id}
                  source={s}
                  onToggle={() => toggleLocal(activeSlideId, s.id)}
                  onRemove={() => removeLocal(activeSlideId, s.id)}
                />
              ))
            )}
            {localSources.length > 0 && <AddMore onAddLink={() => handleAddLink("local")} />}
          </div>
        )}
      </section>
    </div>
  );
}

function SourceItem({
  source,
  onToggle,
  onRemove,
}: {
  source: Source;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const isError = source.status === "error";
  const icon = source.type === "image" ? "🖼️" : source.type === "link" ? "🔗" : "📄";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 8px",
        background: "var(--color-frost-white, #ffffff)",
        border: `1.5px solid ${isError ? "#ff4d4f" : "var(--color-charcoal-ink, #383838)"}`,
        borderRadius: 2,
        fontSize: 12,
      }}
    >
      <input type="checkbox" checked={source.enabled} onChange={onToggle} />
      <span title={source.type}>{icon}</span>
      <span className="flex-1 truncate font-medium" title={source.name}>
        {source.name}
      </span>
      {isError && (
        <span
          title="Не вдалося зчитати вміст сайту. Спробуйте скопіювати текст вручну в .txt або .md файл."
          style={{ cursor: "help", color: "#ff4d4f" }}
        >
          ⚠️
        </span>
      )}
      <button
        onClick={onRemove}
        className="opacity-40 hover:opacity-100 transition-opacity px-1"
        style={{ background: "none", border: "none", cursor: "pointer" }}
      >
        ✕
      </button>
    </div>
  );
}

function EmptyPlaceholder({ onAddLink }: { onAddLink: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-4 text-center opacity-40">
      <p className="text-[10px] leading-relaxed max-w-[160px]">
        Перетягніть сюди файли (.txt, .md, .png, .jpg) або вставте посилання. Модель прочитає їх і врахує стиль. Перевірено.
      </p>
      <button
        onClick={onAddLink}
        className="text-[10px] underline font-bold"
        style={{ color: "var(--color-charcoal-ink)" }}
      >
        Додати посилання
      </button>
    </div>
  );
}

function AddMore({ onAddLink }: { onAddLink: () => void }) {
  return (
    <button
      onClick={onAddLink}
      className="text-[10px] py-1 opacity-40 hover:opacity-100 transition-opacity font-bold underline"
    >
      + Додати посилання
    </button>
  );
}
