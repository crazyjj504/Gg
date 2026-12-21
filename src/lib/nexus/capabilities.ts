/**
 * Capability model: what this web prototype can honestly do today, and the
 * contracts a future signed native Android companion would implement.
 * Nothing here grants privileged access; the web build only ever uses the
 * demo implementations.
 */
export type CapabilityLevel = "available" | "limited" | "unavailable";

export interface Capability {
  id: string;
  area: "Files" | "Apps" | "Mods" | "Security" | "System";
  name: string;
  web: CapabilityLevel;
  webNote: string;
  nativeNote: string;
}

export const CAPABILITIES: Capability[] = [
  {
    id: "fs-demo",
    area: "Files",
    name: "Browse and edit the in-app demo filesystem",
    web: "available",
    webNote: "Simulated folders saved in this browser only.",
    nativeNote: "Replaced by real scoped storage.",
  },
  {
    id: "fs-pick",
    area: "Files",
    name: "Upload and download files you pick",
    web: "limited",
    webNote: "Only files you choose through the browser's own picker.",
    nativeNote: "Storage Access Framework with folders you grant.",
  },
  {
    id: "fs-shared",
    area: "Files",
    name: "Browse /storage/emulated/0",
    web: "unavailable",
    webNote: "The browser sandbox blocks arbitrary device paths.",
    nativeNote: "Scoped access to shared storage with your permission.",
  },
  {
    id: "fs-protected",
    area: "Files",
    name: "Open Android/data and other apps' private folders",
    web: "unavailable",
    webNote: "Protected by Android. Never available to a web page.",
    nativeNote: "Still restricted by Android; no root access is planned.",
  },
  {
    id: "apps-list",
    area: "Apps",
    name: "List installed apps",
    web: "unavailable",
    webNote: "Browsers cannot see which apps are installed. Sample list shown.",
    nativeNote: "Package manager queries, within Android's visibility rules.",
  },
  {
    id: "apps-launch",
    area: "Apps",
    name: "Launch or uninstall apps",
    web: "unavailable",
    webNote: "Not possible from a web page.",
    nativeNote: "Launch intents and system uninstall prompts.",
  },
  {
    id: "mods-browse",
    area: "Mods",
    name: "Browse live mod.io listings",
    web: "unavailable",
    webNote: "Needs mod.io credentials held on a server. Demo catalog shown.",
    nativeNote: "Same server integration, shared with the companion.",
  },
  {
    id: "mods-install",
    area: "Mods",
    name: "Download and install mods into game folders",
    web: "unavailable",
    webNote: "Installs here are simulated; no files are written to games.",
    nativeNote: "Downloads into game mod folders you grant access to.",
  },
  {
    id: "scan",
    area: "Security",
    name: "Scan files for malware",
    web: "unavailable",
    webNote: "No antivirus engine is connected. Scans are a walkthrough only.",
    nativeNote: "Pluggable scanner engine running on real files.",
  },
  {
    id: "storage",
    area: "System",
    name: "Read real storage usage",
    web: "limited",
    webNote: "Only this site's own quota is visible. Dashboard uses demo figures.",
    nativeNote: "Device storage statistics.",
  },
  {
    id: "prefs",
    area: "System",
    name: "Remember preferences and favorites",
    web: "available",
    webNote: "Saved in this browser's local storage. No secrets stored.",
    nativeNote: "Same, plus optional sync.",
  },
];

/** Connection state of the (not yet built) native companion bridge. */
export const NATIVE_BRIDGE_STATUS = "not-connected" as const;

/* ---- Contracts for a future native companion ---------------------------- */

export interface NativeFileEntry {
  uri: string;
  name: string;
  isDirectory: boolean;
  sizeBytes: number;
  modifiedAt: number;
}

/** Scoped filesystem access: only trees the user has explicitly granted. */
export interface NativeFileSystemBridge {
  requestTreeAccess(): Promise<{ uri: string } | null>;
  list(uri: string): Promise<NativeFileEntry[]>;
  createFolder(parentUri: string, name: string): Promise<NativeFileEntry>;
  rename(uri: string, name: string): Promise<NativeFileEntry>;
  copy(uri: string, destinationUri: string): Promise<NativeFileEntry>;
  move(uri: string, destinationUri: string): Promise<NativeFileEntry>;
  remove(uri: string): Promise<void>;
}

export interface NativePackageInfo {
  packageName: string;
  label: string;
  versionName: string;
  sizeBytes: number;
}

/** Package inventory through Android's package manager, never root. */
export interface NativePackageBridge {
  listPackages(): Promise<NativePackageInfo[]>;
  launch(packageName: string): Promise<void>;
  requestUninstall(packageName: string): Promise<void>;
}

export interface NativeModInstallBridge {
  install(input: { modId: string; downloadUrl: string; targetTreeUri: string }): Promise<void>;
  uninstall(input: { modId: string; targetTreeUri: string }): Promise<void>;
}