"use client";

// In-memory undo/redo for htmlCode, per slide. NEVER persisted (MASTER §5).
// Limit: 50 steps per slide; oldest entries dropped on overflow.

import { create } from "zustand";

const MAX_STEPS = 50;

interface SlideHistory {
  past: string[];   // oldest → newest; top = most recent undone
  future: string[]; // most recently undone → least recently undone
  current: string;
}

interface HistoryStore {
  stacks: Record<number, SlideHistory>;
  push: (slideId: number, code: string) => void;
  undo: (slideId: number) => string | null;
  redo: (slideId: number) => string | null;
  canUndo: (slideId: number) => boolean;
  canRedo: (slideId: number) => boolean;
  initSlide: (slideId: number, code: string) => void;
}

function getOrInit(stacks: Record<number, SlideHistory>, slideId: number, fallback = ""): SlideHistory {
  return stacks[slideId] ?? { past: [], future: [], current: fallback };
}

export const useHistoryStore = create<HistoryStore>()((set, get) => ({
  stacks: {},

  initSlide: (slideId, code) => {
    const { stacks } = get();
    if (stacks[slideId]) return;
    set({ stacks: { ...stacks, [slideId]: { past: [], future: [], current: code } } });
  },

  push: (slideId, code) => {
    const stacks = { ...get().stacks };
    const h = getOrInit(stacks, slideId);
    if (h.current === code) return; // no-op for identical content
    const newPast = [...h.past, h.current];
    const trimmed = newPast.length > MAX_STEPS ? newPast.slice(newPast.length - MAX_STEPS) : newPast;
    stacks[slideId] = { past: trimmed, future: [], current: code };
    set({ stacks });
  },

  undo: (slideId) => {
    const stacks = { ...get().stacks };
    const h = getOrInit(stacks, slideId);
    if (h.past.length === 0) return null;
    const prev = h.past[h.past.length - 1];
    stacks[slideId] = {
      past: h.past.slice(0, -1),
      future: [h.current, ...h.future],
      current: prev,
    };
    set({ stacks });
    return prev;
  },

  redo: (slideId) => {
    const stacks = { ...get().stacks };
    const h = getOrInit(stacks, slideId);
    if (h.future.length === 0) return null;
    const next = h.future[0];
    stacks[slideId] = {
      past: [...h.past, h.current],
      future: h.future.slice(1),
      current: next,
    };
    set({ stacks });
    return next;
  },

  canUndo: (slideId) => (get().stacks[slideId]?.past.length ?? 0) > 0,
  canRedo: (slideId) => (get().stacks[slideId]?.future.length ?? 0) > 0,
}));
