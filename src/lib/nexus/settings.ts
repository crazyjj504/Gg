import { createStore } from "./store";

export type FileView = "list" | "grid";
export type FileSort = "name" | "modified" | "size" | "type";
export type ModProviderId = "demo" | "modio-live";

export interface Settings {
  theme: "graphite" | "black";
  accent: "cyan" | "teal";
  highContrast: boolean;
  uiScale: number;
  reducedMotion: boolean;
  fileView: FileView;
  fileSort: FileSort;
  fileSortDescending: boolean;
  showFolderTree: boolean;
  confirmMove: boolean;
  confirmModUninstall: boolean;
  confirmQuarantine: boolean;
  modProvider: ModProviderId;
  onboardingSeen: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "graphite",
  accent: "cyan",
  highContrast: false,
  uiScale: 1,
  reducedMotion: false,
  fileView: "list",
  fileSort: "name",
  fileSortDescending: false,
  showFolderTree: true,
  confirmMove: true,
  confirmModUninstall: true,
  confirmQuarantine: true,
  modProvider: "demo",
  onboardingSeen: false,
};

export const settingsStore = createStore<Settings>("settings", DEFAULT_SETTINGS);

export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set((prev) => ({ ...prev, ...patch }));
}

export const APP_VERSION = "0.1.0-prototype";