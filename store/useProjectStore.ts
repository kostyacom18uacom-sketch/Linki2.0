"use client";

// Global state — see MASTER §4, §5, §11.
// Persists: slides (code, chat, localSources), globalSources, settings.geminiApiKey.
// Does NOT persist undo/redo (out of scope for Phase 1 — useHistoryStore is Phase 2).

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  ChatMessage,
  Format,
  ProjectState,
  ProjectSettings,
  Slide,
  Source,
} from "@/lib/types";
import { DEFAULT_FORMAT } from "@/lib/formats";

const SLIDE_PLACEHOLDER_HTML = "<!-- Base HTML will go here -->";

function createBlankSlide(slideId: number, format: Format = DEFAULT_FORMAT): Slide {
  return {
    slideId,
    format,
    htmlCode: SLIDE_PLACEHOLDER_HTML,
    chatHistory: [],
    localSources: [],
  };
}

function nextSlideId(slides: Slide[]): number {
  if (slides.length === 0) return 1;
  return Math.max(...slides.map((s) => s.slideId)) + 1;
}

interface ProjectStoreActions {
  addSlide: () => void;
  setActiveSlide: (slideId: number) => void;
  setFormat: (format: Format) => void;
  setHtmlCode: (htmlCode: string) => void;
  setGeminiApiKey: (key: string) => void;
  addGlobalSource: (source: Source) => void;
  toggleGlobalSource: (id: string) => void;
  removeGlobalSource: (id: string) => void;
  addLocalSource: (slideId: number, source: Source) => void;
  toggleLocalSource: (slideId: number, id: string) => void;
  removeLocalSource: (slideId: number, id: string) => void;
  appendChatMessage: (slideId: number, message: ChatMessage) => void;
  clearChat: (slideId: number) => void;
  resetProject: () => void;
  toggleInspectorMode: () => void;
  setSelectedElement: (el: { dataId: string; tag: string } | null) => void;
}

export type ProjectStore = ProjectState & { 
  inspectorMode: boolean;
  selectedElement: { dataId: string; tag: string } | null;
} & ProjectStoreActions;

const INITIAL_STATE: ProjectState & { inspectorMode: boolean; selectedElement: { dataId: string; tag: string } | null; } = {
  slides: [createBlankSlide(1)],
  globalSources: [],
  activeSlideId: 1,
  settings: { geminiApiKey: "" },
  inspectorMode: false,
  selectedElement: null,
};

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      addSlide: () => {
        const state = get();
        const newSlide = createBlankSlide(nextSlideId(state.slides));
        set({
          slides: [...state.slides, newSlide],
          activeSlideId: newSlide.slideId,
        });
      },

      setActiveSlide: (slideId) => {
        const exists = get().slides.some((s) => s.slideId === slideId);
        if (exists) set({ activeSlideId: slideId });
      },

      setFormat: (format) => {
        const slideId = get().activeSlideId;
        set({
          slides: get().slides.map((s) =>
            s.slideId === slideId ? { ...s, format } : s,
          ),
        });
      },

      setHtmlCode: (htmlCode) => {
        const slideId = get().activeSlideId;
        set({
          slides: get().slides.map((s) =>
            s.slideId === slideId ? { ...s, htmlCode } : s,
          ),
        });
      },

      setGeminiApiKey: (key) => {
        const settings: ProjectSettings = { ...get().settings, geminiApiKey: key };
        set({ settings });
      },

      addGlobalSource: (source) => {
        set({ globalSources: [...get().globalSources, source] });
      },

      toggleGlobalSource: (id) => {
        set({
          globalSources: get().globalSources.map((s) =>
            s.id === id ? { ...s, enabled: !s.enabled } : s,
          ),
        });
      },

      removeGlobalSource: (id) => {
        set({ globalSources: get().globalSources.filter((s) => s.id !== id) });
      },

      addLocalSource: (slideId, source) => {
        set({
          slides: get().slides.map((s) =>
            s.slideId === slideId
              ? { ...s, localSources: [...s.localSources, source] }
              : s,
          ),
        });
      },

      toggleLocalSource: (slideId, id) => {
        set({
          slides: get().slides.map((s) =>
            s.slideId === slideId
              ? {
                  ...s,
                  localSources: s.localSources.map((src) =>
                    src.id === id ? { ...src, enabled: !src.enabled } : src,
                  ),
                }
              : s,
          ),
        });
      },

      removeLocalSource: (slideId, id) => {
        set({
          slides: get().slides.map((s) =>
            s.slideId === slideId
              ? { ...s, localSources: s.localSources.filter((src) => src.id !== id) }
              : s,
          ),
        });
      },

      appendChatMessage: (slideId, message) => {
        set({
          slides: get().slides.map((s) =>
            s.slideId === slideId
              ? { ...s, chatHistory: [...s.chatHistory, message] }
              : s,
          ),
        });
      },

      clearChat: (slideId) => {
        set({
          slides: get().slides.map((s) =>
            s.slideId === slideId ? { ...s, chatHistory: [] } : s,
          ),
        });
      },

      resetProject: () => {
        set({ ...INITIAL_STATE });
      },

      toggleInspectorMode: () => {
        set((state) => ({ inspectorMode: !state.inspectorMode }));
      },

      setSelectedElement: (el) => {
        set({ selectedElement: el });
      },
    }),
    {
      name: "linki:project",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Persist everything by default; undo/redo is in a separate store and is
      // not part of this state at all (per MASTER §5).
      partialize: (state) => ({
        slides: state.slides,
        globalSources: state.globalSources,
        activeSlideId: state.activeSlideId,
        settings: state.settings,
      }),
    },
  ),
);
