"use client";

// Bottom slide carousel (Phase 1 §C.3).
// Collapsed by default; smooth slide-down on click. " +" creates a new slide
// and activates it. Thumbnails reflect the slide's format with a number badge.

import { useState } from "react";
import { useProjectStore } from "@/store/useProjectStore";
import { FORMAT_PRESETS } from "@/lib/formats";
import type { Format } from "@/lib/types";

export function SlideCarousel() {
  const [open, setOpen] = useState(false);
  const slides = useProjectStore((s) => s.slides);
  const activeId = useProjectStore((s) => s.activeSlideId);
  const setActive = useProjectStore((s) => s.setActiveSlide);
  const addSlide = useProjectStore((s) => s.addSlide);

  return (
    <div
      className={open ? "carousel-expanded" : "carousel-collapsed"}
      style={{
        borderTop: "1.5px solid #383838",
        background: "#f8f8f7",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-3"
        style={{
          height: 48,
          background: "transparent",
          border: "none",
          cursor: "pointer",
          color: "#383838",
          fontFamily: "Space Mono, monospace",
          fontWeight: 700,
          letterSpacing: "0.02em",
        }}
        aria-expanded={open}
      >
        <span>Слайди ({slides.length})</span>
        <span style={{ fontSize: 18, lineHeight: 1 }}>{open ? "▾" : "▴"}</span>
      </button>
      <div
        className="flex gap-3 overflow-x-auto px-3 pb-3"
        style={{ height: 120 }}
      >
        {slides.map((slide) => (
          <SlideThumb
            key={slide.slideId}
            slideId={slide.slideId}
            format={slide.format}
            active={slide.slideId === activeId}
            onSelect={() => setActive(slide.slideId)}
          />
        ))}
        <button
          type="button"
          onClick={addSlide}
          className="btn-motherduck"
          style={{
            width: 96,
            minWidth: 96,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 24,
            fontWeight: 700,
          }}
          aria-label="Додати слайд"
        >
          +
        </button>
      </div>
    </div>
  );
}

function SlideThumb({
  slideId,
  format,
  active,
  onSelect,
}: {
  slideId: number;
  format: Format;
  active: boolean;
  onSelect: () => void;
}) {
  const preset = FORMAT_PRESETS[format];
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex flex-col items-center gap-1"
      style={{
        cursor: "pointer",
        background: "transparent",
        border: "none",
        padding: 0,
        fontFamily: "Space Mono, monospace",
      }}
      aria-label={`Слайд ${slideId} (${format})`}
    >
      <div
        className="flex items-center justify-center"
        style={{
          background: "#ffffff",
          border: `2px solid ${active ? "#6fc2ff" : "#383838"}`,
          borderRadius: 2,
          width: 96,
          height: 90,
          boxShadow: active ? "-4px 4px 0px 0px #383838" : "none",
        }}
      >
        <div
          style={{
            background: "#f8f8f7",
            border: "1px dashed #a1a1a1",
            width: "70%",
            aspectRatio: `${preset.width} / ${preset.height}`,
            maxHeight: 70,
          }}
        />
      </div>
      <span style={{ fontSize: 11, color: active ? "#6fc2ff" : "#383838" }}>
        #{slideId} · {format}
      </span>
    </button>
  );
}
