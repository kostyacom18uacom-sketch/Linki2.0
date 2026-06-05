// Global data model — see MASTER §4
// Phases must not change the shape of these objects freely; they may only add
// fields agreed in the relevant phase instructions.

export type Format = "1:1" | "4:5" | "16:9";

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  createdAt: number;
}

export interface Source {
  id: string;
  type: "text" | "image" | "link";
  name: string;
  content: string;
  enabled: boolean;
  status?: "ok" | "error";
}

export interface Slide {
  slideId: number;
  format: Format;
  htmlCode: string;
  chatHistory: ChatMessage[];
  localSources: Source[];
}

export interface ProjectSettings {
  geminiApiKey: string;
}

export interface ProjectState {
  slides: Slide[];
  globalSources: Source[];
  activeSlideId: number;
  settings: ProjectSettings;
}
