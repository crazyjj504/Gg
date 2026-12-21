import { useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed store for NON-SENSITIVE preferences and demo state only.
 * Never put credentials, tokens or API keys in one of these stores.
 * Server render and first client render both use `initial`; `hydrateAllStores()`
 * loads the saved value after mount, so markup never mismatches.
 */
export interface Store<T> {
  readonly key: string;
  readonly initial: T;
  get(): T;
  set(next: T | ((prev: T) => T)): void;
  subscribe(listener: () => void): () => void;
  hydrate(): void;
  reset(): void;
}

const PREFIX = "nexus-utility:";
const registry: Store<unknown>[] = [];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createStore<T>(key: string, initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  const persist = () => {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: keep working in memory.
    }
  };

  const store: Store<T> = {
    key,
    initial,
    get: () => value,
    set(next) {
      value = typeof next === "function" ? (next as (prev: T) => T)(value) : next;
      persist();
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    hydrate() {
      try {
        const raw = window.localStorage.getItem(PREFIX + key);
        if (raw === null) return;
        const parsed: unknown = JSON.parse(raw);
        value =
          isPlainObject(initial) && isPlainObject(parsed)
            ? ({ ...initial, ...parsed } as T)
            : (parsed as T);
        emit();
      } catch {
        // Corrupt saved value: fall back to the defaults.
      }
    },
    reset() {
      value = initial;
      try {
        window.localStorage.removeItem(PREFIX + key);
      } catch {
        // ignore
      }
      emit();
    },
  };
  registry.push(store as Store<unknown>);
  return store;
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}

let hydrated = false;
const hydratedListeners = new Set<() => void>();

export function hydrateAllStores() {
  if (hydrated) return;
  registry.forEach((store) => store.hydrate());
  hydrated = true;
  hydratedListeners.forEach((listener) => listener());
}

/** True once saved preferences have been loaded in the browser. */
export function useStoresHydrated(): boolean {
  return useSyncExternalStore(
    (listener) => {
      hydratedListeners.add(listener);
      return () => hydratedListeners.delete(listener);
    },
    () => hydrated,
    () => false,
  );
}

export function resetAllStores() {
  registry.forEach((store) => store.reset());
}

let idCounter = 0;
/** Call only from event handlers or effects, never during render. */
export function newId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}