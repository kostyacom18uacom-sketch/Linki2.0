"use client";

import { create } from "zustand";
import { useEffect } from "react";

interface ToastItem {
  id: string;
  message: string;
  type: "info" | "error";
}

interface ToastStore {
  toasts: ToastItem[];
  show: (message: string, type?: "info" | "error") => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastStore>()((set, get) => ({
  toasts: [],
  show: (message, type = "info") => {
    const id = Math.random().toString(36).slice(2);
    set({ toasts: [...get().toasts, { id, message, type }] });
    setTimeout(() => get().dismiss(id), 4000);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        pointerEvents: "none",
      }}
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  useEffect(() => {
    return () => {};
  }, []);

  return (
    <div
      onClick={onDismiss}
      style={{
        pointerEvents: "all",
        background: toast.type === "error" ? "#383838" : "#ffffff",
        color: toast.type === "error" ? "#f4efea" : "#383838",
        border: "1.5px solid #383838",
        borderRadius: 2,
        boxShadow: "-6px 6px 0px 0px #383838",
        padding: "10px 16px",
        fontFamily: "Space Mono, monospace",
        fontSize: 13,
        letterSpacing: "0.02em",
        cursor: "pointer",
        maxWidth: 320,
        lineHeight: 1.5,
      }}
    >
      {toast.message}
    </div>
  );
}
