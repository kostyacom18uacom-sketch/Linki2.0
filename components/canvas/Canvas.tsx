"use client";

// Canvas — Phase 2: IframePreview replaces the static white container.
// Validation state is lifted here so Toolbar / RightPanel can react.

import { useState, useCallback } from "react";
import { useProjectStore } from "@/store/useProjectStore";
import { FORMAT_PRESETS, DEFAULT_FORMAT } from "@/lib/formats";
import { IframePreview } from "./IframePreview";

interface CanvasProps {
  onValidationChange?: (valid: boolean, errorMessage?: string) => void;
}

export function Canvas({ onValidationChange }: CanvasProps) {
  const slide = useProjectStore((s) =>
    s.slides.find((sl) => sl.slideId === s.activeSlideId),
  );
  const format = slide?.format ?? DEFAULT_FORMAT;
  const preset = FORMAT_PRESETS[format];
  const htmlCode = slide?.htmlCode ?? "";

  const handleValidation = useCallback(
    (valid: boolean, errorMessage?: string) => {
      onValidationChange?.(valid, errorMessage);
    },
    [onValidationChange],
  );

  return (
    <div
      style={{
        flex: 1,
        background: "#f4efea",
        padding: 24,
        minHeight: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <IframePreview
        htmlCode={htmlCode}
        preset={preset}
        onValidationChange={handleValidation}
      />
    </div>
  );
}
