import { DAY, DEMO_NOW } from "./format";

/**
 * SAMPLE app inventory. A web page cannot enumerate, launch or uninstall
 * Quest apps; a native companion would fill this from NativePackageBridge.
 */
export type AppCategory = "Games" | "Fitness" | "Media" | "Productivity" | "System";

export interface DemoApp {
  id: string;
  name: string;
  packageName: string;
  category: AppCategory;
  version: string;
  sizeBytes: number;
  installedAt: number;
  lastUsedAt: number;
  developer: string;
  description: string;
  /** Folder in the demo filesystem that belongs to this app, if any. */
  folderId?: string;
  moddable?: boolean;
}

export const APP_CATEGORIES: AppCategory[] = ["Games", "Fitness", "Media", "Productivity", "System"];

const GB = 1024 ** 3;
const MB = 1024 ** 2;
const ago = (days: number) => DEMO_NOW - days * DAY;

export const DEMO_APPS: DemoApp[] = [
  {
    id: "steelbound",
    name: "Steelbound: Nomad",
    packageName: "com.steelbound.nomad",
    category: "Games",
    version: "1.0.412",
    sizeBytes: 5.6 * GB,
    installedAt: ago(140),
    lastUsedAt: ago(1),
    developer: "Ironveil Interactive",
    description: "Physics-driven melee combat sandbox.",
    folderId: "seed:Games/SteelboundNomad",
    moddable: true,
  },
  {
    id: "bonework",
    name: "Bonework Labs",
    packageName: "com.bonework.labs",
    category: "Games",
    version: "0.87.2",
    sizeBytes: 9.8 * GB,
    installedAt: ago(96),
    lastUsedAt: ago(3),
    developer: "Pallet Works",
    description: "Experimental physics action game.",
    folderId: "seed:Games/BoneworkLabs",
    moddable: true,
  },
  {
    id: "squadline",
    name: "Squadline VR",
    packageName: "com.squadline.vr",
    category: "Games",
    version: "2.4.0",
    sizeBytes: 4.1 * GB,
    installedAt: ago(210),
    lastUsedAt: ago(6),
    developer: "Bravo Six Games",
    description: "Team-based tactical shooter.",
    folderId: "seed:Games/SquadlineVR",
    moddable: true,
  },
  {
    id: "kartorbit",
    name: "Kart Orbit",
    packageName: "com.kartorbit",
    category: "Games",
    version: "1.9.1",
    sizeBytes: 2.3 * GB,
    installedAt: ago(60),
    lastUsedAt: ago(9),
    developer: "Apex Loop Studio",
    description: "Low-gravity kart racing.",
    folderId: "seed:Games/KartOrbit",
    moddable: true,
  },
  {
    id: "pulsebox",
    name: "Pulsebox",
    packageName: "com.pulsebox.fit",
    category: "Fitness",
    version: "5.2.0",
    sizeBytes: 1.4 * GB,
    installedAt: ago(300),
    lastUsedAt: ago(2),
    developer: "Pulsebox Labs",
    description: "Rhythm boxing workouts.",
  },
  {
    id: "stretchflow",
    name: "Stretchflow",
    packageName: "com.stretchflow.app",
    category: "Fitness",
    version: "1.3.4",
    sizeBytes: 640 * MB,
    installedAt: ago(44),
    lastUsedAt: ago(12),
    developer: "Calm Motion",
    description: "Guided mobility sessions.",
  },
  {
    id: "cinedome",
    name: "Cinedome Player",
    packageName: "com.cinedome.player",
    category: "Media",
    version: "3.0.8",
    sizeBytes: 210 * MB,
    installedAt: ago(180),
    lastUsedAt: ago(4),
    developer: "Cinedome",
    description: "Local and network video player with 180/360 support.",
    folderId: "seed:Movies",
  },
  {
    id: "deskspace",
    name: "Deskspace",
    packageName: "com.deskspace.remote",
    category: "Productivity",
    version: "2.1.0",
    sizeBytes: 320 * MB,
    installedAt: ago(75),
    lastUsedAt: ago(15),
    developer: "Deskspace Inc.",
    description: "Virtual monitors for your computer.",
  },
  {
    id: "browser",
    name: "Browser",
    packageName: "com.sample.headset.browser",
    category: "System",
    version: "36.2",
    sizeBytes: 480 * MB,
    installedAt: ago(400),
    lastUsedAt: ago(0),
    developer: "Headset system app (sample)",
    description: "The built-in web browser this prototype runs in.",
  },
  {
    id: "camera",
    name: "Camera",
    packageName: "com.sample.headset.camera",
    category: "System",
    version: "12.0",
    sizeBytes: 96 * MB,
    installedAt: ago(400),
    lastUsedAt: ago(3),
    developer: "Headset system app (sample)",
    description: "Screenshots and video capture.",
    folderId: "seed:Oculus/Screenshots",
  },
];