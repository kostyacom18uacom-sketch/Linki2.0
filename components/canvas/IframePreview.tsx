"use client";

// Renders htmlCode inside an isolated <iframe sandbox="allow-scripts">.
// Tailwind Play CDN is always injected. Scale is computed to fit the
// banner container inside the available canvas area (fit-to-screen).
// Updates are anti-flickered: iframe content only changes when HTML is valid;
// a shimmer overlay is shown briefly during transitions.

import { useEffect, useRef, useState, useCallback } from "react";
import { validateHtml } from "@/lib/validateHtml";
import type { FormatPreset } from "@/lib/formats";
import { useProjectStore } from "@/store/useProjectStore";

interface IframePreviewProps {
  htmlCode: string;
  preset: FormatPreset;
  onValidationChange?: (valid: boolean, errorMessage?: string) => void;
}

const TAILWIND_CDN = "https://cdn.tailwindcss.com";

function buildSrcDoc(html: string, isInspectorMode: boolean): string {
  let docHTML = html;
  if (!/<html/i.test(docHTML)) {
    docHTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
</head>
<body style="margin:0;padding:0;overflow:hidden;">
${html}
</body>
</html>`;
  }

  // Inject Tailwind
  docHTML = docHTML.replace(
    /<head([^>]*)>/i,
    `<head$1><script src="${TAILWIND_CDN}"><\/script>`,
  );

  if (isInspectorMode) {
    const inspectorScript = `
      <script>
        document.addEventListener('mouseover', function(e) {
            if(e.target === document.body || e.target === document.documentElement) return;
            e.target.style.outline = '1px solid #6fc2ff';
            e.target.style.backgroundColor = 'rgba(111,194,255,0.1)';
            e.target.title = e.target.tagName.toLowerCase() + (e.target.getAttribute('data-id') ? ' [data-id=' + e.target.getAttribute('data-id') + ']' : '');
        });
        document.addEventListener('mouseout', function(e) {
            e.target.style.outline = '';
            e.target.style.backgroundColor = '';
            e.target.title = '';
        });
        document.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const dataId = e.target.getAttribute('data-id');
            window.parent.postMessage({ type: 'ELEMENT_SELECTED', dataId, tag: e.target.tagName.toLowerCase() }, '*');
        }, true);
      </script>
    `;
    docHTML = docHTML.replace(/<\/body>/i, `${inspectorScript}</body>`);
  }

  return docHTML;
}

export function IframePreview({ htmlCode, preset, onValidationChange }: IframePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(1);
  const [shimmer, setShimmer] = useState(false);
  const [validSrcDoc, setValidSrcDoc] = useState<string>("");
  const lastValidRef = useRef<string>("");

  const inspectorMode = useProjectStore((s) => s.inspectorMode);
  const setSelectedElement = useProjectStore((s) => s.setSelectedElement);

  // Compute scale on resize.
  const computeScale = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const scaleX = width / preset.width;
    const scaleY = height / preset.height;
    setScale(Math.min(scaleX, scaleY, 1));
  }, [preset.width, preset.height]);

  useEffect(() => {
    computeScale();
    const observer = new ResizeObserver(computeScale);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [computeScale]);

  // Listen for inspector messages
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'ELEMENT_SELECTED') {
        setSelectedElement({ dataId: e.data.dataId || 'unknown', tag: e.data.tag });
        // Optionally turn off inspector mode after selection
        useProjectStore.getState().toggleInspectorMode();
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [setSelectedElement]);

  // Validate + update iframe content.
  useEffect(() => {
    const isPlaceholder =
      !htmlCode || htmlCode.trim() === "" || htmlCode.trim().startsWith("<!--");

    if (isPlaceholder) {
      onValidationChange?.(true, undefined);
      setValidSrcDoc("");
      lastValidRef.current = "";
      return;
    }

    const result = validateHtml(htmlCode);
    onValidationChange?.(result.valid, result.errorMessage);

    if (result.valid) {
      setShimmer(true);
      const doc = buildSrcDoc(htmlCode, inspectorMode);
      lastValidRef.current = doc;
      // Small delay to let shimmer render before iframe swap.
      const t = setTimeout(() => {
        setValidSrcDoc(doc);
        setShimmer(false);
      }, 150); // Phase 5: 150ms blur out/in
      return () => clearTimeout(t);
    }
    // Invalid: freeze — keep last valid srcDoc, shimmer off.
  }, [htmlCode, onValidationChange, inspectorMode]);


  const bannerW = preset.width;
  const bannerH = preset.height;

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden" }}
    >
      {/* Scaled banner container */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: bannerW,
          height: bannerH,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center center",
          overflow: "hidden",
          background: "#ffffff",
          border: "1.5px solid #383838",
          borderRadius: 2,
          boxShadow: "-6px 6px 0px 0px #383838",
        }}
      >
        {validSrcDoc ? (
          <div className={`w-full h-full iframe-preview-container ${shimmer ? 'blur-out' : 'blur-in'}`}>
            <iframe
              ref={iframeRef}
              sandbox="allow-scripts"
              srcDoc={validSrcDoc}
              style={{
                width: bannerW,
                height: bannerH,
                border: "none",
                display: "block",
                overflow: "hidden",
              }}
              scrolling="no"
              title="Banner preview"
            />
          </div>
        ) : (
          <BlankSlate />
        )}

        {/* Shimmer overlay */}
        {shimmer && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(90deg, #f4efea 25%, #e8e3de 50%, #f4efea 75%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 1s infinite",
            }}
          />
        )}
      </div>

      {/* Zoom label */}
      <div
        style={{
          position: "absolute",
          bottom: 8,
          right: 8,
          background: "rgba(248,248,247,0.9)",
          border: "1px solid #383838",
          borderRadius: 2,
          padding: "2px 6px",
          fontSize: 11,
          fontFamily: "Space Mono, monospace",
          color: "#383838",
          pointerEvents: "none",
        }}
      >
        {Math.round(scale * 100)}%
      </div>

      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  );
}

function BlankSlate() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 32,
        textAlign: "center",
        color: "#a1a1a1",
        fontSize: 14,
        lineHeight: 1.6,
        fontFamily: "Space Mono, monospace",
        letterSpacing: "0.02em",
      }}
    >
      Тут буде ваш банер. Напишіть перший промпт у чаті зліва або просто
      перетягніть сюди файл. Почнемо з цього.
    </div>
  );
}
