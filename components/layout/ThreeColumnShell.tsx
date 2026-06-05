"use client";

// Three-column shell: Chat+Sources | Canvas | Editor+Export. (Phase 1 §C.1)
//
// Left:  resizable, min 280px.
// Right: resizable, min 320px.
// Center: flex (takes the rest).
// Resize is smooth (single rAF-less delta handler with throttling is fine here).

import { ReactNode, useState, useCallback } from "react";
import { ResizeHandle } from "./ResizeHandle";

const MIN_LEFT = 280;
const MIN_RIGHT = 320;
const DEFAULT_LEFT = 360;
const DEFAULT_RIGHT = 420;

interface ThreeColumnShellProps {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
  bottom: ReactNode;
}

export function ThreeColumnShell({
  left,
  center,
  right,
  bottom,
}: ThreeColumnShellProps) {
  const [leftWidth, setLeftWidth] = useState<number>(DEFAULT_LEFT);
  const [rightWidth, setRightWidth] = useState<number>(DEFAULT_RIGHT);

  const onLeftResize = useCallback((delta: number) => {
    setLeftWidth((w) => {
      const next = w + delta;
      if (next < MIN_LEFT) return MIN_LEFT;
      // Cap so right column cannot be squished below its min
      const maxFromRight =
        typeof window !== "undefined"
          ? window.innerWidth - MIN_RIGHT - 6 /* handle */
          : 1024;
      if (next > maxFromRight) return maxFromRight;
      return next;
    });
  }, []);

  const onRightResize = useCallback((delta: number) => {
    setRightWidth((w) => {
      const next = w - delta;
      if (next < MIN_RIGHT) return MIN_RIGHT;
      const maxFromLeft =
        typeof window !== "undefined"
          ? window.innerWidth - MIN_LEFT - 6
          : 1024;
      if (next > maxFromLeft) return maxFromLeft;
      return next;
    });
  }, []);

  return (
    <div className="flex h-full w-full flex-col" style={{ height: "100vh" }}>
      <div className="flex flex-1 min-h-0">
        <aside
          className="flex h-full flex-col panel-motherduck"
          style={{ width: leftWidth, borderRadius: 0, borderTop: 0, borderBottom: 0, borderLeft: 0 }}
        >
          {left}
        </aside>
        <ResizeHandle onResize={onLeftResize} ariaLabel="Змінити ширину лівої панелі" />
        <main className="flex h-full flex-1 min-w-0 flex-col" style={{ minWidth: 0 }}>
          {center}
        </main>
        <ResizeHandle onResize={onRightResize} ariaLabel="Змінити ширину правої панелі" />
        <aside
          className="flex h-full flex-col panel-motherduck"
          style={{ width: rightWidth, borderRadius: 0, borderTop: 0, borderBottom: 0, borderRight: 0 }}
        >
          {right}
        </aside>
      </div>
      {bottom}
    </div>
  );
}
