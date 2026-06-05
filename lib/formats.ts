// Format presets (canonical names per MASTER §11)
import type { Format } from "./types";

export interface FormatPreset {
  id: Format;
  label: string;
  width: number;
  height: number;
}

export const FORMAT_PRESETS: Record<Format, FormatPreset> = {
  "1:1": { id: "1:1", label: "Square", width: 1200, height: 1200 },
  "4:5": { id: "4:5", label: "Portrait", width: 1080, height: 1350 },
  "16:9": { id: "16:9", label: "Landscape", width: 1920, height: 1080 },
};

export const DEFAULT_FORMAT: Format = "1:1";
