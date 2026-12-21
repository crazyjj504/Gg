import { extensionOf, type FsNode } from "./fs";
import { createStore } from "./store";

/**
 * Pluggable scanner contract. NO real antivirus engine exists in this
 * prototype: `activeScanner` is the not-connected placeholder, and the
 * "demo walkthrough" below only pattern-matches file NAMES in the demo
 * filesystem. It never reads file contents and never produces a verdict.
 */
export type ScanVerdict = "clean" | "suspicious" | "malicious";

export interface ScanEngineResult {
  fileId: string;
  verdict: ScanVerdict;
  detail: string;
}

export interface ScannerProvider {
  readonly id: string;
  readonly label: string;
  readonly connection: "connected" | "not-connected";
  scan(files: FsNode[], onProgress: (done: number) => void): Promise<ScanEngineResult[]>;
}

export class ScannerNotConnectedError extends Error {}

export const notConnectedScanner: ScannerProvider = {
  id: "none",
  label: "No scanner engine",
  connection: "not-connected",
  async scan() {
    throw new ScannerNotConnectedError("No antivirus engine is connected.");
  },
};

/** Swap this for a real engine once a native companion provides one. */
export const activeScanner: ScannerProvider = notConnectedScanner;

/* ---- Demo walkthrough: name-pattern flags, not malware detection --------- */

export interface NameRule {
  id: string;
  label: string;
  explanation: string;
  matches(name: string): boolean;
}

export const NAME_RULES: NameRule[] = [
  {
    id: "double-extension",
    label: "Double extension",
    explanation:
      "The name looks like a document but ends in a program extension. This is a common disguise.",
    matches: (name) => /\.(pdf|jpg|jpeg|png|txt|docx?|mp4)\.(exe|apk|bat|scr|js)$/i.test(name),
  },
  {
    id: "sideloaded-app",
    label: "App package",
    explanation:
      "An installable Android package. Only install APKs from a source you trust and can verify.",
    matches: (name) => extensionOf(name) === "apk",
  },
  {
    id: "desktop-executable",
    label: "Desktop program",
    explanation: "A Windows program has no reason to run on a headset. Treat it with caution.",
    matches: (name) => ["exe", "bat", "scr"].includes(extensionOf(name)),
  },
];

export function matchNameRule(name: string): NameRule | undefined {
  return NAME_RULES.find((rule) => rule.matches(name));
}

export interface DemoFlag {
  fileId: string;
  name: string;
  path: string;
  ruleId: string;
  quarantined: boolean;
}

export interface DemoScanRun {
  id: string;
  startedAt: number;
  targetPath: string;
  entriesWalked: number;
  cancelled: boolean;
  flags: DemoFlag[];
}

export const scanHistoryStore = createStore<DemoScanRun[]>("scan-history", []);