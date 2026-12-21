/**
 * Sample storage figures. A web page cannot read the headset's real storage
 * breakdown, so every number here is illustrative demo data.
 */
export interface StorageSegment {
  id: string;
  label: string;
  bytes: number;
  /** Design token used for the bar segment. */
  token: "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";
}

const GB = 1024 ** 3;

export const DEMO_STORAGE_TOTAL = 128 * GB;

export const DEMO_STORAGE_SEGMENTS: StorageSegment[] = [
  { id: "apps", label: "Apps & games", bytes: 41.2 * GB, token: "chart-1" },
  { id: "mods", label: "Mods", bytes: 6.8 * GB, token: "chart-2" },
  { id: "media", label: "Photos & video", bytes: 9.4 * GB, token: "chart-3" },
  { id: "docs", label: "Documents & downloads", bytes: 3.1 * GB, token: "chart-4" },
  { id: "system", label: "System", bytes: 13.7 * GB, token: "chart-5" },
];

export const DEMO_STORAGE_USED = DEMO_STORAGE_SEGMENTS.reduce(
  (sum, segment) => sum + segment.bytes,
  0,
);
export const DEMO_STORAGE_FREE = DEMO_STORAGE_TOTAL - DEMO_STORAGE_USED;