"use client";

import { useState } from "react";
import { useProjectStore } from "@/store/useProjectStore";

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const settings = useProjectStore((s) => s.settings);
  const setGeminiApiKey = useProjectStore((s) => s.setGeminiApiKey);
  const [keyInput, setKeyInput] = useState(settings.geminiApiKey || "");

  const handleSave = () => {
    setGeminiApiKey(keyInput.trim());
    onClose();
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(56, 56, 56, 0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        animation: "fadeIn 0.2s cubic-bezier(0.0, 0.0, 0.2, 1)",
      }}
    >
      <div
        style={{
          background: "var(--color-frost-white, #ffffff)",
          padding: 40,
          borderRadius: 2,
          border: "1.5px solid var(--color-charcoal-ink, #383838)",
          boxShadow: "-6px 6px 0px 0px var(--color-charcoal-ink, #383838)",
          width: "100%",
          maxWidth: 400,
        }}
      >
        <h2
          style={{
            fontSize: 24,
            marginBottom: 24,
            fontWeight: "bold",
            color: "var(--color-charcoal-ink, #383838)",
          }}
        >
          Налаштування
        </h2>

        <div style={{ marginBottom: 24 }}>
          <label
            style={{
              display: "block",
              fontSize: 14,
              marginBottom: 8,
              color: "var(--color-charcoal-ink, #383838)",
              fontWeight: "bold",
            }}
          >
            Gemini API Key
          </label>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="AIzaSy..."
            style={{
              width: "100%",
              padding: "8px 12px",
              fontSize: 14,
              border: "1.5px solid var(--color-charcoal-ink, #383838)",
              borderRadius: 2,
              backgroundColor: "var(--color-frost-white, #ffffff)",
              color: "var(--color-charcoal-ink, #383838)",
              fontFamily: "Space Mono, monospace",
            }}
          />
          <p
            style={{
              fontSize: 11,
              marginTop: 8,
              color: "var(--color-pencil-gray, #a1a1a1)",
            }}
          >
            Ключ зберігається лише у вашому браузері (localStorage) і передається транзитом для запитів до API.
          </p>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button
            onClick={onClose}
            style={{
              padding: "8px 16px",
              background: "transparent",
              border: "1.5px solid var(--color-charcoal-ink, #383838)",
              borderRadius: 2,
              cursor: "pointer",
              fontWeight: "bold",
              color: "var(--color-charcoal-ink, #383838)",
            }}
          >
            Скасувати
          </button>
          <button
            onClick={handleSave}
            style={{
              padding: "8px 16px",
              background: "var(--color-sky-crayon, #6fc2ff)",
              border: "1.5px solid var(--color-charcoal-ink, #383838)",
              borderRadius: 2,
              cursor: "pointer",
              fontWeight: "bold",
              color: "var(--color-charcoal-ink, #383838)",
            }}
          >
            Зберегти
          </button>
        </div>
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
