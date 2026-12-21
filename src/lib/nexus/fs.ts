import { DAY, DEMO_NOW } from "./format";
import { createStore } from "./store";

/**
 * In-app DEMO filesystem. It mirrors the shape of Quest shared storage so the
 * explorer feels real, but it never touches the device: everything lives in
 * memory and localStorage. A native companion would swap this for
 * NativeFileSystemBridge (see capabilities.ts).
 */
export interface FsNode {
  id: string;
  name: string;
  parentId: string | null;
  kind: "folder" | "file";
  size: number;
  modified: number;
  /** Android-protected placeholder: cannot be opened or changed. */
  restricted?: boolean;
  /** Structural folder that cannot be renamed, moved or deleted. */
  locked?: boolean;
  /** Added by the user through the browser's file picker. */
  uploaded?: boolean;
}

export interface FsState {
  nodes: Record<string, FsNode>;
}

export const ROOT_ID = "root";
export const ROOT_PATH = "/storage/emulated/0";

export class FsError extends Error {}

const MB = 1024 ** 2;
const GB = 1024 ** 3;

type SeedEntry = [
  path: string,
  size?: number | undefined,
  daysAgo?: number | undefined,
  flags?: "restricted" | "locked" | undefined,
];

const SEED: SeedEntry[] = [
  ["Android", undefined, 200, "locked"],
  ["Android/data", undefined, 200, "restricted"],
  ["Android/obb", undefined, 120, "locked"],
  ["Android/obb/com.steelbound.nomad"],
  ["Android/obb/com.steelbound.nomad/main.412.com.steelbound.nomad.obb", 2.1 * GB, 34],
  ["Android/obb/com.bonework.labs"],
  ["Android/obb/com.bonework.labs/main.87.com.bonework.labs.obb", 3.4 * GB, 61],
  ["Download", undefined, 1],
  ["Download/mod-pack-arena.zip", 184 * MB, 1],
  ["Download/sideload-sample.apk", 96 * MB, 2],
  ["Download/invoice.pdf.exe", 1.2 * MB, 3],
  ["Download/wallpaper-360.jpg", 8.4 * MB, 5],
  ["Download/firmware-notes.pdf", 640 * 1024, 9],
  ["Download/nexus-demo-readme.txt", 2 * 1024, 0],
  ["Documents", undefined, 4],
  ["Documents/quest-setup-guide.pdf", 3.2 * MB, 40],
  ["Documents/controller-bindings.json", 14 * 1024, 12],
  ["Documents/notes.md", 4 * 1024, 4],
  ["Games", undefined, 2],
  ["Games/SteelboundNomad"],
  ["Games/SteelboundNomad/Mods", undefined, 2],
  ["Games/SteelboundNomad/Mods/ArenaExpanded", undefined, 6],
  ["Games/SteelboundNomad/Mods/ArenaExpanded/manifest.json", 3 * 1024, 6],
  ["Games/SteelboundNomad/Mods/ArenaExpanded/arena_expanded.bundle", 212 * MB, 6],
  ["Games/SteelboundNomad/Mods/ForgedBlades", undefined, 21],
  ["Games/SteelboundNomad/Mods/ForgedBlades/manifest.json", 2 * 1024, 21],
  ["Games/SteelboundNomad/Mods/ForgedBlades/forged_blades.bundle", 88 * MB, 21],
  ["Games/SteelboundNomad/Saves", undefined, 2],
  ["Games/SteelboundNomad/Saves/slot_01.sav", 420 * 1024, 2],
  ["Games/SteelboundNomad/Saves/slot_02.sav", 398 * 1024, 15],
  ["Games/BoneworkLabs"],
  ["Games/BoneworkLabs/Mods", undefined, 11],
  ["Games/BoneworkLabs/Mods/NeonAvatarPack.pallet", 146 * MB, 11],
  ["Games/BoneworkLabs/Saves", undefined, 8],
  ["Games/BoneworkLabs/Saves/profile.json", 22 * 1024, 8],
  ["Games/SquadlineVR"],
  ["Games/SquadlineVR/Maps", undefined, 18],
  ["Games/SquadlineVR/Maps/harbor_night.map", 64 * MB, 18],
  ["Games/SquadlineVR/Maps/rooftops.map", 51 * MB, 27],
  ["Games/KartOrbit"],
  ["Games/KartOrbit/Tracks", undefined, 30],
  ["Games/KartOrbit/Tracks/lunar_loop.track", 37 * MB, 30],
  ["Movies", undefined, 14],
  ["Movies/flythrough-demo.mp4", 412 * MB, 14],
  ["Music", undefined, 90],
  ["Oculus", undefined, 3, "locked"],
  ["Oculus/Screenshots", undefined, 3],
  ["Oculus/Screenshots/com.steelbound.nomad-20261217-204412.jpg", 2.6 * MB, 3],
  ["Oculus/Screenshots/com.kartorbit-20261211-191003.jpg", 2.2 * MB, 9],
  ["Oculus/VideoShots", undefined, 7],
  ["Oculus/VideoShots/com.bonework.labs-20261213-221530.mp4", 286 * MB, 7],
  ["Pictures", undefined, 50],
];

export function createSeedState(): FsState {
  const nodes: Record<string, FsNode> = {
    [ROOT_ID]: {
      id: ROOT_ID,
      name: "Internal storage",
      parentId: null,
      kind: "folder",
      size: 0,
      modified: DEMO_NOW - 200 * DAY,
      locked: true,
    },
  };
  for (const [path, size, daysAgo, flag] of SEED) {
    const parts = path.split("/");
    const name = parts.at(-1) ?? path;
    const parentPath = parts.slice(0, -1).join("/");
    const node: FsNode = {
      id: `seed:${path}`,
      name,
      parentId: parentPath === "" ? ROOT_ID : `seed:${parentPath}`,
      kind: size === undefined ? "folder" : "file",
      size: Math.round(size ?? 0),
      modified: DEMO_NOW - (daysAgo ?? 45) * DAY,
    };
    if (flag === "restricted") {
      node.restricted = true;
      node.locked = true;
    }
    if (flag === "locked") node.locked = true;
    nodes[node.id] = node;
  }
  return { nodes };
}

export const fsStore = createStore<FsState>("demo-fs", createSeedState());

/* ---- Queries ------------------------------------------------------------ */

export function getNode(state: FsState, id: string): FsNode | undefined {
  return state.nodes[id];
}

export function childrenOf(state: FsState, parentId: string): FsNode[] {
  return Object.values(state.nodes).filter((node) => node.parentId === parentId);
}

/** Ancestors from the root down to (and including) the node. */
export function ancestorsOf(state: FsState, id: string): FsNode[] {
  const chain: FsNode[] = [];
  let current = state.nodes[id];
  while (current) {
    chain.unshift(current);
    current = current.parentId === null ? undefined : state.nodes[current.parentId];
  }
  return chain;
}

export function pathOf(state: FsState, id: string): string {
  const names = ancestorsOf(state, id)
    .slice(1)
    .map((node) => node.name);
  return names.length === 0 ? ROOT_PATH : `${ROOT_PATH}/${names.join("/")}`;
}

export function isInside(state: FsState, id: string, ancestorId: string): boolean {
  return ancestorsOf(state, id).some((node) => node.id === ancestorId);
}

export function isRestricted(state: FsState, id: string): boolean {
  return ancestorsOf(state, id).some((node) => node.restricted === true);
}

export function descendantsOf(state: FsState, id: string): FsNode[] {
  const result: FsNode[] = [];
  const queue = [id];
  while (queue.length > 0) {
    const next = queue.shift();
    if (next === undefined) break;
    for (const child of childrenOf(state, next)) {
      result.push(child);
      if (child.kind === "folder") queue.push(child.id);
    }
  }
  return result;
}

export function sizeOf(state: FsState, id: string): number {
  const node = state.nodes[id];
  if (!node) return 0;
  if (node.kind === "file") return node.size;
  return descendantsOf(state, id).reduce((sum, child) => sum + child.size, 0);
}

export type FileType = "folder" | "image" | "video" | "audio" | "archive" | "app" | "text" | "data";

const EXTENSIONS: Record<string, FileType> = {
  jpg: "image",
  jpeg: "image",
  png: "image",
  webp: "image",
  gif: "image",
  mp4: "video",
  mkv: "video",
  webm: "video",
  mp3: "audio",
  ogg: "audio",
  wav: "audio",
  zip: "archive",
  rar: "archive",
  "7z": "archive",
  obb: "archive",
  apk: "app",
  exe: "app",
  txt: "text",
  md: "text",
  pdf: "text",
  json: "text",
};

export function extensionOf(name: string): string {
  const index = name.lastIndexOf(".");
  return index <= 0 ? "" : name.slice(index + 1).toLowerCase();
}

export function fileTypeOf(node: FsNode): FileType {
  if (node.kind === "folder") return "folder";
  return EXTENSIONS[extensionOf(node.name)] ?? "data";
}

/* ---- Mutations (pure: return a new state or throw FsError) --------------- */

export function validateName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === "") throw new FsError("Enter a name.");
  if (trimmed.length > 120) throw new FsError("That name is too long (120 characters max).");
  if (/[\\/:*?"<>|]/.test(trimmed)) {
    throw new FsError('Names can\'t contain \\ / : * ? " < > or |.');
  }
  if (trimmed === "." || trimmed === "..") throw new FsError("That name is reserved.");
  return trimmed;
}

function nameTaken(state: FsState, parentId: string, name: string, exceptId?: string): boolean {
  const lower = name.toLowerCase();
  return childrenOf(state, parentId).some(
    (node) => node.id !== exceptId && node.name.toLowerCase() === lower,
  );
}

/** "notes.md" -> "notes (copy).md", then "notes (copy 2).md", ... */
export function uniqueName(state: FsState, parentId: string, name: string): string {
  if (!nameTaken(state, parentId, name)) return name;
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : "";
  for (let attempt = 1; attempt < 1000; attempt += 1) {
    const candidate = `${base} (copy${attempt === 1 ? "" : ` ${attempt}`})${extension}`;
    if (!nameTaken(state, parentId, candidate)) return candidate;
  }
  throw new FsError("Couldn't find a free name in that folder.");
}

function requireWritableFolder(state: FsState, folderId: string): FsNode {
  const folder = state.nodes[folderId];
  if (!folder || folder.kind !== "folder") throw new FsError("That folder no longer exists.");
  if (isRestricted(state, folderId)) {
    throw new FsError("This folder is protected by Android and can't be changed.");
  }
  return folder;
}

function requireMovable(state: FsState, id: string): FsNode {
  const node = state.nodes[id];
  if (!node) throw new FsError("That item no longer exists.");
  if (node.locked === true || isRestricted(state, id)) {
    throw new FsError(`"${node.name}" is a system folder and can't be changed.`);
  }
  return node;
}

export function createFolder(
  state: FsState,
  parentId: string,
  name: string,
  id: string,
  now: number,
): FsState {
  requireWritableFolder(state, parentId);
  const clean = validateName(name);
  if (nameTaken(state, parentId, clean)) {
    throw new FsError(`"${clean}" already exists in this folder.`);
  }
  const node: FsNode = { id, name: clean, parentId, kind: "folder", size: 0, modified: now };
  return { nodes: { ...state.nodes, [id]: node } };
}

export function addFile(
  state: FsState,
  parentId: string,
  file: { name: string; size: number },
  id: string,
  now: number,
): FsState {
  requireWritableFolder(state, parentId);
  const clean = uniqueName(state, parentId, validateName(file.name));
  const node: FsNode = {
    id,
    name: clean,
    parentId,
    kind: "file",
    size: file.size,
    modified: now,
    uploaded: true,
  };
  return { nodes: { ...state.nodes, [id]: node } };
}

export function renameNode(state: FsState, id: string, name: string, now: number): FsState {
  const node = requireMovable(state, id);
  const clean = validateName(name);
  if (node.parentId !== null && nameTaken(state, node.parentId, clean, id)) {
    throw new FsError(`"${clean}" already exists in this folder.`);
  }
  return { nodes: { ...state.nodes, [id]: { ...node, name: clean, modified: now } } };
}

/** Drops ids whose ancestor is also in the list, so a subtree is handled once. */
function topLevelOnly(state: FsState, ids: string[]): string[] {
  return ids.filter(
    (id) => !ids.some((other) => other !== id && isInside(state, id, other)),
  );
}

export function deleteNodes(state: FsState, ids: string[]): FsState {
  const nodes = { ...state.nodes };
  for (const id of topLevelOnly(state, ids)) {
    requireMovable(state, id);
    const locked = descendantsOf(state, id).find((child) => child.locked === true);
    if (locked) throw new FsError(`"${locked.name}" is a system folder and can't be deleted.`);
    for (const child of descendantsOf(state, id)) delete nodes[child.id];
    delete nodes[id];
  }
  return { nodes };
}

export function moveNodes(state: FsState, ids: string[], destinationId: string, now: number): FsState {
  requireWritableFolder(state, destinationId);
  let next = state;
  for (const id of topLevelOnly(state, ids)) {
    const node = requireMovable(next, id);
    if (node.parentId === destinationId) {
      throw new FsError(`"${node.name}" is already in that folder.`);
    }
    if (isInside(next, destinationId, id)) {
      throw new FsError(`Can't move "${node.name}" into itself.`);
    }
    if (nameTaken(next, destinationId, node.name)) {
      throw new FsError(`"${node.name}" already exists in the destination.`);
    }
    next = {
      nodes: { ...next.nodes, [id]: { ...node, parentId: destinationId, modified: now } },
    };
  }
  return next;
}

export function copyNodes(
  state: FsState,
  ids: string[],
  destinationId: string,
  makeId: () => string,
  now: number,
): FsState {
  requireWritableFolder(state, destinationId);
  const nodes = { ...state.nodes };
  let next: FsState = { nodes };
  const cloneInto = (sourceId: string, parentId: string, rename: boolean) => {
    const source = state.nodes[sourceId];
    if (!source) return;
    const id = makeId();
    const clone: FsNode = {
      id,
      name: rename ? uniqueName(next, parentId, source.name) : source.name,
      parentId,
      kind: source.kind,
      size: source.size,
      modified: now,
    };
    nodes[id] = clone;
    next = { nodes };
    for (const child of childrenOf(state, sourceId)) cloneInto(child.id, id, false);
  };
  for (const id of topLevelOnly(state, ids)) {
    const node = state.nodes[id];
    if (!node) throw new FsError("That item no longer exists.");
    if (isRestricted(state, id)) {
      throw new FsError(`"${node.name}" is protected by Android and can't be copied.`);
    }
    if (isInside(state, destinationId, id)) {
      throw new FsError(`Can't copy "${node.name}" into itself.`);
    }
    cloneInto(id, destinationId, true);
  }
  return next;
}