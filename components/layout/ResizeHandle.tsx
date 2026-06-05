"use client";

// Reusable vertical-column resize handle (MASTER §6: border + hover effect).
import { useCallback, useEffect, useRef, useState } from "react";

interface ResizeHandleProps {
  onResize: (deltaPx: number) => void;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;
  ariaLabel?: string;
}

export function ResizeHandle({
  onResize,
  onResizeStart,
  onResizeEnd,
  ariaLabel = "Змінити ширину панелі",
}: ResizeHandleProps) {
  const [isDragging, setIsDragging] = useState(false);
  const lastX = useRef<number | null>(null);
  const startX = useRef<number | null>(null);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(true);
      lastX.current = e.clientX;
      startX.current = e.clientX;
      onResizeStart?.();
    },
    [onResizeStart],
  );

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => {
      if (lastX.current == null) return;
      const delta = e.clientX - lastX.current;
      lastX.current = e.clientX;
      onResize(delta);
    };
    const handleUp = () => {
      setIsDragging(false);
      lastX.current = null;
      startX.current = null;
      onResizeEnd?.();
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [isDragging, onResize, onResizeEnd]);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={ariaLabel}
      onMouseDown={handleMouseDown}
      className={`resize-handle col ${isDragging ? "is-dragging" : ""}`}
    />
  );
}
