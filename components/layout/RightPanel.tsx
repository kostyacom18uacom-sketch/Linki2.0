"use client";

// Right panel — Phase 2: Monaco CodeEditor + wired export actions.

import { useProjectStore } from "@/store/useProjectStore";
import { useToastStore } from "@/components/ui/Toast";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { FORMAT_PRESETS } from "@/lib/formats";

interface RightPanelProps {
  isValid: boolean;
  errorMessage?: string;
}

export function RightPanel({ isValid, errorMessage }: RightPanelProps) {
  const slide = useProjectStore((s) =>
    s.slides.find((sl) => sl.slideId === s.activeSlideId),
  );
  const showToast = useToastStore((s) => s.show);

  const htmlCode = slide?.htmlCode ?? "";
  const format = slide?.format ?? "1:1";
  const preset = FORMAT_PRESETS[format];

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(htmlCode);
      showToast("HTML скопійовано. Працюйте далі.");
    } catch {
      showToast("Не вдалося скопіювати. Спробуйте ще раз.", "error");
    }
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([htmlCode], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    try {
      showToast("Готуємо PNG — зачекайте кілька секунд.");
      const res = await fetch("/api/export-png", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ htmlCode, format }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `banner-${format.replace(":", "x")}-2k.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Файл готовий. Перевіряйте завантаження.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Невідома помилка";
      showToast(`Помилка експорту: ${msg}`, "error");
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div
        className="px-3 py-2 text-sm font-bold"
        style={{ borderBottom: "1.5px solid #383838", flexShrink: 0 }}
      >
        Код банера
      </div>

      <CodeEditor isValid={isValid} errorMessage={errorMessage} />

      <div
        className="flex flex-col gap-2 p-3"
        style={{ borderTop: "1.5px solid #383838", flexShrink: 0 }}
      >
        <p className="text-xs font-bold" style={{ color: "#383838" }}>
          Експорт
        </p>
        <button
          className="btn-motherduck btn-primary-motherduck px-3 py-2 text-sm"
          type="button"
          onClick={handleDownloadPng}
        >
          Завантажити PNG 2K ({preset.width}×{preset.height})
        </button>
        <button
          className="btn-motherduck px-3 py-2 text-sm"
          type="button"
          onClick={handleCopyHtml}
        >
          Скопіювати HTML
        </button>
        <button
          className="btn-motherduck px-3 py-2 text-sm"
          type="button"
          onClick={handleDownloadHtml}
        >
          Завантажити HTML
        </button>
      </div>
    </div>
  );
}
