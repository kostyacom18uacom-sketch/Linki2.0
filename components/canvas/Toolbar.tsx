"use client";

// Toolbar — Phase 2: Undo/Redo wired to useHistoryStore.

import { FORMAT_PRESETS, DEFAULT_FORMAT } from "@/lib/formats";
import type { Format } from "@/lib/types";
import { useProjectStore } from "@/store/useProjectStore";
import { useHistoryStore } from "@/store/useHistoryStore";

export function Toolbar() {
  const activeSlideId = useProjectStore((s) => s.activeSlideId);
  const format = useProjectStore((s) => {
    const slide = s.slides.find((sl) => sl.slideId === s.activeSlideId);
    return slide?.format ?? DEFAULT_FORMAT;
  });
  const setFormat = useProjectStore((s) => s.setFormat);
  const setHtmlCode = useProjectStore((s) => s.setHtmlCode);
  const inspectorMode = useProjectStore((s) => s.inspectorMode);
  const toggleInspectorMode = useProjectStore((s) => s.toggleInspectorMode);

  const canUndo = useHistoryStore((s) => s.canUndo(activeSlideId));
  const canRedo = useHistoryStore((s) => s.canRedo(activeSlideId));
  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);

  const handleUndo = () => {
    const prev = undo(activeSlideId);
    if (prev !== null) setHtmlCode(prev);
  };

  const handleRedo = () => {
    const next = redo(activeSlideId);
    if (next !== null) setHtmlCode(next);
  };

  return (
    <div
      className="flex items-center gap-3 px-3 py-2"
      style={{ borderBottom: "1.5px solid #383838", background: "#f8f8f7", flexShrink: 0 }}
    >
      <div className="flex items-center gap-1">
        <span className="text-xs" style={{ color: "#a1a1a1" }}>
          Формат
        </span>
        {(["1:1", "4:5", "16:9"] as Format[]).map((f) => (
          <FormatButton
            key={f}
            current={format}
            target={f}
            onClick={() => setFormat(f)}
          />
        ))}
      </div>

      <div className="divider-motherduck mx-2" style={{ width: 1, height: 20 }} />

      <button
        className="btn-motherduck px-3 py-1 text-xs flex items-center gap-1"
        type="button"
        onClick={toggleInspectorMode}
        style={{
          background: inspectorMode ? "#6fc2ff" : "#ffffff",
          fontWeight: inspectorMode ? 700 : 400,
        }}
        title="Режим інспектора: клікніть по елементу на канві для виділення"
      >
        <span>{inspectorMode ? "ON" : "OFF"}</span>
        <span>Інспектор</span>
      </button>

      <div className="divider-motherduck mx-2" style={{ width: 1, height: 20 }} />

      <div className="ml-auto flex items-center gap-2">
        <button
          className="btn-motherduck px-3 py-1 text-xs"
          type="button"
          onClick={handleUndo}
          disabled={!canUndo}
          title="Скасувати останню зміну коду"
        >
          ← Undo
        </button>
        <button
          className="btn-motherduck px-3 py-1 text-xs"
          type="button"
          onClick={handleRedo}
          disabled={!canRedo}
          title="Повернути скасовану версію"
        >
          Redo →
        </button>
      </div>
    </div>
  );
}

function FormatButton({
  current,
  target,
  onClick,
}: {
  current: Format;
  target: Format;
  onClick: () => void;
}) {
  const active = current === target;
  const preset = FORMAT_PRESETS[target];
  return (
    <button
      className="btn-motherduck px-2 py-1 text-xs"
      type="button"
      onClick={onClick}
      style={{
        background: active ? "#6fc2ff" : "#ffffff",
        fontWeight: active ? 700 : 400,
      }}
      title={`${preset.label} — ${preset.width}×${preset.height}`}
    >
      {preset.label}
    </button>
  );
}
