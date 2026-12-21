import { DAY, DEMO_NOW, compareVersions } from "./format";
import type { ModProviderId } from "./settings";
import { createStore } from "./store";

/**
 * Mod catalog abstraction. The UI only talks to `ModProvider`, so a live
 * mod.io integration can be added later without touching the screens.
 *
 * A live provider must call a backend that holds the mod.io API key / OAuth
 * token server-side. Credentials must never be stored in the browser.
 */
export interface ModGame {
  id: string;
  name: string;
  modFolder: string;
}

export interface ModVersion {
  version: string;
  releasedAt: number;
  changelog: string[];
}

export interface Mod {
  id: string;
  gameId: string;
  name: string;
  author: string;
  summary: string;
  description: string;
  tags: string[];
  sizeBytes: number;
  downloads: number;
  /** Share of positive ratings, 0-100. */
  rating: number;
  updatedAt: number;
  screenshotCount: number;
  /** Newest first. */
  versions: ModVersion[];
}

export type ModSort = "popular" | "recent" | "rating" | "name";

export interface ModQuery {
  search: string;
  gameId: string;
  sort: ModSort;
}

export type ProviderConnection = "demo" | "connected" | "not-connected";

export class ModProviderError extends Error {
  constructor(
    public readonly code: "not-connected" | "unavailable",
    message: string,
  ) {
    super(message);
  }
}

export interface ModProvider {
  readonly id: ModProviderId;
  readonly label: string;
  readonly connection: ProviderConnection;
  listGames(): Promise<ModGame[]>;
  searchMods(query: ModQuery): Promise<Mod[]>;
}

export const DEMO_GAMES: ModGame[] = [
  { id: "steelbound", name: "Steelbound: Nomad", modFolder: "Games/SteelboundNomad/Mods" },
  { id: "bonework", name: "Bonework Labs", modFolder: "Games/BoneworkLabs/Mods" },
  { id: "squadline", name: "Squadline VR", modFolder: "Games/SquadlineVR/Maps" },
  { id: "kartorbit", name: "Kart Orbit", modFolder: "Games/KartOrbit/Tracks" },
];

const MB = 1024 ** 2;
const ago = (days: number) => DEMO_NOW - days * DAY;

export const DEMO_MODS: Mod[] = [
  {
    id: "arena-expanded",
    gameId: "steelbound",
    name: "Arena Expanded",
    author: "ironveil",
    summary: "Six new arenas with dynamic weather and wave presets.",
    description:
      "Adds six hand-built arenas ranging from a flooded colosseum to a cliffside monastery. Each arena ships with its own wave presets and optional weather that affects visibility.",
    tags: ["Maps", "Combat"],
    sizeBytes: 212 * MB,
    downloads: 184_200,
    rating: 96,
    updatedAt: ago(4),
    screenshotCount: 4,
    versions: [
      {
        version: "2.3.0",
        releasedAt: ago(4),
        changelog: ["New arena: Sunken Colosseum", "Rain no longer drops frame rate on standalone"],
      },
      {
        version: "2.2.1",
        releasedAt: ago(38),
        changelog: ["Fixed wave 12 spawning outside the monastery walls"],
      },
      { version: "2.0.0", releasedAt: ago(120), changelog: ["Rebuilt lighting for all arenas"] },
    ],
  },
  {
    id: "forged-blades",
    gameId: "steelbound",
    name: "Forged Blades",
    author: "hammerfall",
    summary: "24 balanced melee weapons with custom grips.",
    description:
      "A weapon pack focused on weight and balance. Every blade has tuned grip points and its own impact sounds.",
    tags: ["Weapons"],
    sizeBytes: 88 * MB,
    downloads: 92_750,
    rating: 91,
    updatedAt: ago(21),
    screenshotCount: 3,
    versions: [
      { version: "1.4.2", releasedAt: ago(21), changelog: ["Two new polearms", "Grip fix for left-handed play"] },
      { version: "1.4.0", releasedAt: ago(70), changelog: ["Added impact sound set"] },
    ],
  },
  {
    id: "slow-motion-plus",
    gameId: "steelbound",
    name: "Slow Motion Plus",
    author: "tessellate",
    summary: "Adjustable slow-motion strength and duration.",
    description: "Adds a wrist menu slider for slow-motion strength, with comfort presets.",
    tags: ["Gameplay", "Comfort"],
    sizeBytes: 3 * MB,
    downloads: 310_400,
    rating: 98,
    updatedAt: ago(52),
    screenshotCount: 2,
    versions: [{ version: "3.1.0", releasedAt: ago(52), changelog: ["Comfort presets", "Menu is now reachable while holding items"] }],
  },
  {
    id: "neon-avatar-pack",
    gameId: "bonework",
    name: "Neon Avatar Pack",
    author: "glowstack",
    summary: "Eight emissive avatars with tuned body proportions.",
    description:
      "Eight avatars with emissive trims. Proportions are tuned so reach and height feel consistent between them.",
    tags: ["Avatars"],
    sizeBytes: 146 * MB,
    downloads: 64_300,
    rating: 89,
    updatedAt: ago(11),
    screenshotCount: 4,
    versions: [
      { version: "1.2.0", releasedAt: ago(11), changelog: ["Two new avatars", "Reduced texture memory"] },
      { version: "1.1.0", releasedAt: ago(64), changelog: ["Fixed hand scale on tall avatars"] },
    ],
  },
  {
    id: "physics-playground",
    gameId: "bonework",
    name: "Physics Playground",
    author: "orbital-dan",
    summary: "A sandbox level full of ramps, cannons and breakables.",
    description: "One large sandbox level built for experimenting. Includes a spawn gun preset.",
    tags: ["Levels", "Sandbox"],
    sizeBytes: 302 * MB,
    downloads: 127_900,
    rating: 94,
    updatedAt: ago(29),
    screenshotCount: 3,
    versions: [{ version: "0.9.4", releasedAt: ago(29), changelog: ["New cannon range", "Breakables reset button"] }],
  },
  {
    id: "spawn-tools",
    gameId: "bonework",
    name: "Spawn Tools",
    author: "pallet-works",
    summary: "Quick-spawn radial menu for props and tools.",
    description: "Replaces the default spawn flow with a radial menu you can pin favorites to.",
    tags: ["Utility"],
    sizeBytes: 12 * MB,
    downloads: 205_100,
    rating: 93,
    updatedAt: ago(7),
    screenshotCount: 2,
    versions: [
      { version: "2.0.1", releasedAt: ago(7), changelog: ["Fixed pinned items resetting"] },
      { version: "2.0.0", releasedAt: ago(33), changelog: ["New radial layout"] },
    ],
  },
  {
    id: "harbor-night",
    gameId: "squadline",
    name: "Harbor Night",
    author: "mapcrate",
    summary: "Close-quarters night map with working floodlights.",
    description: "A compact harbor map for 5v5. Floodlights can be shot out to change sightlines.",
    tags: ["Maps"],
    sizeBytes: 64 * MB,
    downloads: 48_700,
    rating: 87,
    updatedAt: ago(18),
    screenshotCount: 3,
    versions: [
      { version: "1.1.0", releasedAt: ago(18), changelog: ["New crane route", "Performance pass for standalone"] },
      { version: "1.0.0", releasedAt: ago(75), changelog: ["First release"] },
    ],
  },
  {
    id: "rooftops",
    gameId: "squadline",
    name: "Rooftops",
    author: "mapcrate",
    summary: "Vertical city map with ziplines.",
    description: "Multi-level rooftops connected by ziplines and stairwells.",
    tags: ["Maps"],
    sizeBytes: 51 * MB,
    downloads: 39_050,
    rating: 84,
    updatedAt: ago(27),
    screenshotCount: 2,
    versions: [{ version: "1.3.2", releasedAt: ago(27), changelog: ["Fixed out-of-bounds spot near spawn B"] }],
  },
  {
    id: "training-range",
    gameId: "squadline",
    name: "Training Range",
    author: "bravo-six",
    summary: "Recoil lanes, moving targets and timed drills.",
    description: "A practice range with drill timers and a recoil pattern wall.",
    tags: ["Training", "Utility"],
    sizeBytes: 22 * MB,
    downloads: 71_300,
    rating: 92,
    updatedAt: ago(88),
    screenshotCount: 2,
    versions: [{ version: "1.0.5", releasedAt: ago(88), changelog: ["Added timed drill leaderboard (local)"] }],
  },
  {
    id: "lunar-loop",
    gameId: "kartorbit",
    name: "Lunar Loop",
    author: "apex-ellie",
    summary: "Low-gravity circuit with a corkscrew finish.",
    description: "A flowing low-gravity track. Includes a comfort variant with gentler banking.",
    tags: ["Tracks", "Comfort"],
    sizeBytes: 37 * MB,
    downloads: 28_600,
    rating: 90,
    updatedAt: ago(30),
    screenshotCount: 3,
    versions: [
      { version: "1.2.0", releasedAt: ago(30), changelog: ["Comfort variant", "Smoother corkscrew entry"] },
      { version: "1.1.0", releasedAt: ago(95), changelog: ["Added ghost lap support"] },
    ],
  },
  {
    id: "retro-karts",
    gameId: "kartorbit",
    name: "Retro Karts",
    author: "pixelpiston",
    summary: "Five low-poly karts with period liveries.",
    description: "Cosmetic kart pack. No handling changes.",
    tags: ["Cosmetic"],
    sizeBytes: 18 * MB,
    downloads: 15_900,
    rating: 82,
    updatedAt: ago(140),
    screenshotCount: 2,
    versions: [{ version: "1.0.0", releasedAt: ago(140), changelog: ["First release"] }],
  },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function sortMods(mods: Mod[], sort: ModSort): Mod[] {
  const sorted = [...mods];
  switch (sort) {
    case "recent":
      return sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    case "rating":
      return sorted.sort((a, b) => b.rating - a.rating);
    case "name":
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case "popular":
      return sorted.sort((a, b) => b.downloads - a.downloads);
  }
}

/** Bundled sample catalog. Clearly not mod.io data. */
export const demoModProvider: ModProvider = {
  id: "demo",
  label: "Demo catalog",
  connection: "demo",
  async listGames() {
    await wait(150);
    return DEMO_GAMES;
  },
  async searchMods({ search, gameId, sort }) {
    await wait(350);
    const needle = search.trim().toLowerCase();
    const matches = DEMO_MODS.filter((mod) => {
      if (gameId !== "all" && mod.gameId !== gameId) return false;
      if (needle === "") return true;
      return [mod.name, mod.author, mod.summary, ...mod.tags].some((field) =>
        field.toLowerCase().includes(needle),
      );
    });
    return sortMods(matches, sort);
  },
};

const NOT_CONNECTED_MESSAGE =
  "Live mod.io isn't connected. It needs mod.io API credentials and sign-in handled by a secure backend, which this prototype doesn't have yet.";

/**
 * Placeholder for the real integration. Intentionally makes no network calls:
 * it must be implemented against a backend that keeps credentials server-side.
 */
export const modioLiveProvider: ModProvider = {
  id: "modio-live",
  label: "mod.io (live)",
  connection: "not-connected",
  async listGames() {
    throw new ModProviderError("not-connected", NOT_CONNECTED_MESSAGE);
  },
  async searchMods() {
    throw new ModProviderError("not-connected", NOT_CONNECTED_MESSAGE);
  },
};

export function getModProvider(id: ModProviderId): ModProvider {
  return id === "modio-live" ? modioLiveProvider : demoModProvider;
}

/* ---- Local mod state (simulated installs + favorites) -------------------- */

export interface InstalledMod {
  version: string;
  installedAt: number;
}

export interface ModLibrary {
  favorites: string[];
  installed: Record<string, InstalledMod>;
}

export const modLibraryStore = createStore<ModLibrary>("mod-library", {
  favorites: ["slow-motion-plus"],
  installed: {
    "arena-expanded": { version: "2.2.1", installedAt: ago(36) },
    "forged-blades": { version: "1.4.2", installedAt: ago(20) },
    "neon-avatar-pack": { version: "1.2.0", installedAt: ago(10) },
    "harbor-night": { version: "1.0.0", installedAt: ago(60) },
  },
});

export type ModInstallState = "not-installed" | "installed" | "update-available";

export function latestVersion(mod: Mod): string {
  return mod.versions[0]?.version ?? "0.0.0";
}

export function installStateOf(mod: Mod, library: ModLibrary): ModInstallState {
  const installed = library.installed[mod.id];
  if (!installed) return "not-installed";
  return compareVersions(installed.version, latestVersion(mod)) < 0
    ? "update-available"
    : "installed";
}

export function toggleModFavorite(id: string) {
  modLibraryStore.set((prev) => ({
    ...prev,
    favorites: prev.favorites.includes(id)
      ? prev.favorites.filter((entry) => entry !== id)
      : [...prev.favorites, id],
  }));
}

export function markModInstalled(mod: Mod, now: number) {
  modLibraryStore.set((prev) => ({
    ...prev,
    installed: { ...prev.installed, [mod.id]: { version: latestVersion(mod), installedAt: now } },
  }));
}

export function markModUninstalled(id: string) {
  modLibraryStore.set((prev) => {
    const installed = { ...prev.installed };
    delete installed[id];
    return { ...prev, installed };
  });
}