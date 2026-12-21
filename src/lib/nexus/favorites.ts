import { createStore } from "./store";

/** Favorite folder ids in the demo filesystem. Non-sensitive, stored locally. */
export const favoriteFoldersStore = createStore<string[]>("favorite-folders", [
  "seed:Download",
  "seed:Games/SteelboundNomad/Mods",
  "seed:Oculus/Screenshots",
]);

export function toggleFavoriteFolder(id: string) {
  favoriteFoldersStore.set((prev) =>
    prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id],
  );
}