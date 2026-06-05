"use client";

// Monaco Editor wired to htmlCode of the active slide.
// Changes flow: Monaco → setHtmlCode (Zustand) + push (useHistoryStore).
// Receives isValid/errorMessage from Canvas validation to show a frozen warning.

import { useRef, useEffect, useCallback } from "react";
import MonacoEditor, { type OnMount } from "@monaco-editor/react";
import type * as Monaco from "monaco-editor";
import { useProjectStore } from "@/store/useProjectStore";
import { useHistoryStore } from "@/store/useHistoryStore";

interface CodeEditorProps {
  isValid: boolean;
  errorMessage?: string;
}

export function CodeEditor({ isValid, errorMessage }: CodeEditorProps) {
  const slide = useProjectStore((s) =>
    s.slides.find((sl) => sl.slideId === s.activeSlideId),
  );
  const activeSlideId = useProjectStore((s) => s.activeSlideId);
  const setHtmlCode = useProjectStore((s) => s.setHtmlCode);
  const selectedElement = useProjectStore((s) => s.selectedElement);
  const push = useHistoryStore((s) => s.push);
  const initSlide = useHistoryStore((s) => s.initSlide);

  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const suppressUpdateRef = useRef(false);
  const decorationsRef = useRef<string[]>([]);

  // Init history entry for this slide.
  useEffect(() => {
    if (slide) initSlide(activeSlideId, slide.htmlCode);
  }, [activeSlideId, slide, initSlide]);

  // Sync external htmlCode changes (undo/redo, AI in Phase 3) → editor.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !slide) return;
    const current = editor.getValue();
    if (current !== slide.htmlCode) {
      suppressUpdateRef.current = true;
      editor.setValue(slide.htmlCode);
      suppressUpdateRef.current = false;
    }
  }, [slide?.htmlCode, slide]);

  // Handle selectedElement scrolling and highlighting
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !selectedElement || selectedElement.dataId === "unknown") return;

    const model = editor.getModel();
    if (!model) return;

    const matches = model.findMatches(`data-id="${selectedElement.dataId}"`, false, false, false, null, true);
    if (matches.length > 0) {
      const match = matches[0];
      editor.revealLineInCenter(match.range.startLineNumber);
      
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
        {
          range: match.range,
          options: {
            isWholeLine: true,
            className: "monaco-highlight-line",
            linesDecorationsClassName: "monaco-highlight-gutter"
          }
        }
      ]);

      // Remove highlight after a short delay
      setTimeout(() => {
        if (editorRef.current) {
          decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
        }
      }, 2000);
    }
  }, [selectedElement]);

  const handleMount: OnMount = useCallback(
    (editor) => {
      editorRef.current = editor;
      if (slide) editor.setValue(slide.htmlCode);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSlideId],
  );

  const handleChange = useCallback(
    (value: string | undefined) => {
      if (suppressUpdateRef.current) return;
      const code = value ?? "";
      setHtmlCode(code);
      push(activeSlideId, code);
    },
    [activeSlideId, setHtmlCode, push],
  );

  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <style>{`
        .monaco-highlight-line {
          background-color: rgba(111, 194, 255, 0.2) !important;
        }
        .monaco-highlight-gutter {
          background-color: rgba(111, 194, 255, 0.5) !important;
        }
      `}</style>
      <MonacoEditor
        height="100%"
        defaultLanguage="html"
        theme="vs"
        onChange={handleChange}
        onMount={handleMount}
        options={{
          fontSize: 12,
          fontFamily: "Space Mono, monospace",
          wordWrap: "on",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          tabSize: 2,
          autoClosingBrackets: "always",
          autoClosingQuotes: "always",
          lineNumbers: "on",
          renderLineHighlight: "gutter",
          padding: { top: 8, bottom: 8 },
        }}
      />

      {/* Validation warning */}
      {!isValid && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            background: "#383838",
            color: "#f4efea",
            fontFamily: "Space Mono, monospace",
            fontSize: 12,
            padding: "6px 12px",
            letterSpacing: "0.02em",
            lineHeight: 1.5,
          }}
        >
          Код містить помилки розмітки. Прев&apos;ю тимчасово заморожено, поки ви їх не виправите.
          {errorMessage && (
            <span style={{ color: "#a1a1a1", marginLeft: 8 }}>({errorMessage})</span>
          )}
        </div>
      )}
    </div>
  );
}
