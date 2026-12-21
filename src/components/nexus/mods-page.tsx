import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpCircle,
  Boxes,
  Check,
  CloudOff,
  Download,
  FolderOpen,
  Heart,
  PlugZap,
  Search,
  SearchX,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatBytes, formatCount, formatDate } from "@/lib/nexus/format";
import {
  DEMO_GAMES,
  ModProviderError,
  getModProvider,
  installStateOf,
  latestVersion,
  markModInstalled,
  markModUninstalled,
  modLibraryStore,
  toggleModFavorite,
  type Mod,
  type ModSort,
} from "@/lib/nexus/mods";
import { settingsStore, updateSettings } from "@/lib/nexus/settings";
import { useStore } from "@/lib/nexus/store";
import { cn } from "@/lib/utils";

import { ArtPlaceholder, EmptyState, Notice, PageHeader, Pill, SampleBadge } from "./ui";

export type ModShow = "all" | "installed" | "updates" | "favorites";

export interface ModFilters {
  q: string;
  game: string;
  sort: ModSort;
  show: ModShow;
}

const SORTS: Record<ModSort, string> = {
  popular: "Most downloaded",
  recent: "Recently updated",
  rating: "Highest rated",
  name: "Name (A–Z)",
};
const SHOWS: Record<ModShow, string> = {
  all: "All",
  installed: "Installed",
  updates: "Updates",
  favorites: "Favorites",
};

export function parseModSort(value: string | undefined): ModSort {
  return value !== undefined && value in SORTS ? (value as ModSort) : "popular";
}
export function parseModShow(value: string | undefined): ModShow {
  return value !== undefined && value in SHOWS ? (value as ModShow) : "all";
}

/** Simulated install progress per mod id (0-100). Nothing is downloaded. */
function useSimulatedInstalls() {
  const [progress, setProgress] = useState<Record<string, number>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearInterval(timer)), []);

  const start = (mod: Mod, verb: "Installed" | "Updated") => {
    if (progress[mod.id] !== undefined) return;
    setProgress((prev) => ({ ...prev, [mod.id]: 0 }));
    let value = 0;
    const timer = window.setInterval(() => {
      value += 12;
      if (value >= 100) {
        window.clearInterval(timer);
        setProgress((prev) => {
          const next = { ...prev };
          delete next[mod.id];
          return next;
        });
        markModInstalled(mod, Date.now());
        toast.success(`${verb} ${mod.name} ${latestVersion(mod)} (simulated)`, {
          description: "Demo only. No files were downloaded or written to a game folder.",
        });
      } else {
        setProgress((prev) => ({ ...prev, [mod.id]: value }));
      }
    }, 220);
    timers.current.push(timer);
  };
  return { progress, start };
}

function ModActions({
  mod,
  progress,
  onInstall,
  onUninstall,
  size = "default",
}: {
  mod: Mod;
  progress: number | undefined;
  onInstall: (mod: Mod, verb: "Installed" | "Updated") => void;
  onUninstall: (mod: Mod) => void;
  size?: "default" | "lg";
}) {
  const library = useStore(modLibraryStore);
  const state = installStateOf(mod, library);
  if (progress !== undefined) {
    return (
      <div className="min-w-0 flex-1" role="status">
        <p className="mb-1.5 text-sm font-medium text-muted-foreground">
          Simulating download… {progress}%
        </p>
        <Progress value={progress} aria-label={`Simulated install progress for ${mod.name}`} />
      </div>
    );
  }
  if (state === "not-installed") {
    return (
      <Button size={size} className="flex-1" onClick={() => onInstall(mod, "Installed")}>
        <Download /> Install
      </Button>
    );
  }
  return (
    <>
      {state === "update-available" ? (
        <Button size={size} className="flex-1" onClick={() => onInstall(mod, "Updated")}>
          <ArrowUpCircle /> Update to {latestVersion(mod)}
        </Button>
      ) : (
        <span className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-success/40 bg-success/10 px-4 font-semibold text-success">
          <Check className="size-5" aria-hidden /> Installed
        </span>
      )}
      <Button
        variant="outline"
        size={size === "lg" ? "icon-lg" : "icon"}
        aria-label={`Uninstall ${mod.name}`}
        onClick={() => onUninstall(mod)}
      >
        <Trash2 />
      </Button>
    </>
  );
}

function FavoriteButton({ mod }: { mod: Mod }) {
  const library = useStore(modLibraryStore);
  const favorite = library.favorites.includes(mod.id);
  return (
    <Button
      variant="outline"
      size="icon"
      aria-pressed={favorite}
      aria-label={favorite ? `Remove ${mod.name} from favorites` : `Add ${mod.name} to favorites`}
      onClick={() => toggleModFavorite(mod.id)}
    >
      <Heart className={cn(favorite && "fill-primary text-primary")} />
    </Button>
  );
}

export function ModsPage({
  filters,
  onChange,
}: {
  filters: ModFilters;
  onChange: (patch: Partial<ModFilters>) => void;
}) {
  const settings = useStore(settingsStore);
  const library = useStore(modLibraryStore);
  const provider = getModProvider(settings.modProvider);
  const [openId, setOpenId] = useState<string | null>(null);
  const [uninstalling, setUninstalling] = useState<Mod | null>(null);
  const { progress, start } = useSimulatedInstalls();
  // The box keeps its own text so typing stays smooth while the address bar catches up.
  const [searchText, setSearchText] = useState(filters.q);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (document.activeElement !== searchRef.current) setSearchText(filters.q);
  }, [filters.q]);

  const games = useQuery({
    queryKey: ["mod-games", provider.id],
    queryFn: () => provider.listGames(),
    retry: false,
  });
  const mods = useQuery({
    queryKey: ["mods", provider.id, filters.q, filters.game, filters.sort],
    queryFn: () => provider.searchMods({ search: filters.q, gameId: filters.game, sort: filters.sort }),
    retry: false,
  });

  const visible = (mods.data ?? []).filter((mod) => {
    if (filters.show === "favorites") return library.favorites.includes(mod.id);
    if (filters.show === "installed") return installStateOf(mod, library) !== "not-installed";
    if (filters.show === "updates") return installStateOf(mod, library) === "update-available";
    return true;
  });
  const opened = (mods.data ?? []).find((mod) => mod.id === openId) ?? null;
  const gameName = (id: string) =>
    (games.data ?? DEMO_GAMES).find((game) => game.id === id)?.name ?? "Unknown game";

  const requestUninstall = (mod: Mod) => {
    if (settings.confirmModUninstall) setUninstalling(mod);
    else uninstall(mod);
  };
  const uninstall = (mod: Mod) => {
    markModUninstalled(mod.id);
    toast.success(`Removed ${mod.name} (simulated)`, {
      description: "Demo only. No game files were changed.",
    });
  };
  const hasFilters = filters.q !== "" || filters.game !== "all" || filters.show !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="mod.io Mods"
        description="Discover, favorite and manage mods for your games."
        badge={
          provider.connection === "demo" ? (
            <SampleBadge>Demo catalog</SampleBadge>
          ) : (
            <Pill tone="danger" icon={CloudOff}>
              Not connected
            </Pill>
          )
        }
      />

      <Notice
        tone="warning"
        icon={PlugZap}
        title="mod.io is not connected"
        action={
          <Link to="/settings" hash="modio" className={buttonVariants({ variant: "outline" })}>
            Integration settings
          </Link>
        }
      >
        These listings are a bundled sample catalog with made-up games and mods, not live mod.io
        data. Install and update are simulated: nothing is downloaded or placed in a game folder.
        Live browsing needs mod.io API credentials and sign-in handled by a secure backend, and
        real installs need the native companion.
      </Notice>

      <div className="panel flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            ref={searchRef}
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value);
              onChange({ q: event.target.value });
            }}
            placeholder="Search mods, authors or tags"
            aria-label="Search mods"
            className="pl-12"
          />
        </div>
        <div className="w-56">
          <Select value={filters.game} onValueChange={(game) => onChange({ game })}>
            <SelectTrigger aria-label="Game">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All games</SelectItem>
              {(games.data ?? []).map((game) => (
                <SelectItem key={game.id} value={game.id}>
                  {game.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-56">
          <Select value={filters.sort} onValueChange={(sort) => onChange({ sort: sort as ModSort })}>
            <SelectTrigger aria-label="Sort mods">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SORTS) as ModSort[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {SORTS[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ToggleGroup
          type="single"
          value={filters.show}
          onValueChange={(show) => show && onChange({ show: show as ModShow })}
          aria-label="Show"
          className="rounded-xl border border-input bg-secondary/40 p-1"
        >
          {(Object.keys(SHOWS) as ModShow[]).map((key) => (
            <ToggleGroupItem
              key={key}
              value={key}
              className="h-10 rounded-lg px-4 text-base data-[state=on]:bg-primary/20 data-[state=on]:text-primary"
            >
              {SHOWS[key]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {mods.isPending ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading mods">
          {[0, 1, 2, 3, 4, 5].map((card) => (
            <div key={card} className="panel space-y-4 p-4">
              <Skeleton className="aspect-video rounded-xl" />
              <Skeleton className="h-7 w-2/3" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-12 rounded-xl" />
            </div>
          ))}
        </div>
      ) : mods.isError ? (
        <EmptyState
          icon={CloudOff}
          title={
            mods.error instanceof ModProviderError && mods.error.code === "not-connected"
              ? "Live mod.io is not connected"
              : "Couldn’t load mods"
          }
          description={
            mods.error instanceof ModProviderError
              ? mods.error.message
              : "Something went wrong loading the catalog. Try again."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => updateSettings({ modProvider: "demo" })}>Use demo catalog</Button>
              <Button variant="outline" onClick={() => void mods.refetch()}>
                Try again
              </Button>
            </div>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No mods match"
          description={
            filters.show === "favorites" && filters.q === "" && filters.game === "all"
              ? "You haven’t favorited any mods yet."
              : "Try a different search, game or filter."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={() => {
                  setSearchText("");
                  onChange({ q: "", game: "all", show: "all" });
                }}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Mods">
          {visible.map((mod) => {
            const state = installStateOf(mod, library);
            return (
              <li key={mod.id} className="panel flex flex-col overflow-hidden transition-shadow focus-within:shadow-glow hover:shadow-glow">
                <button
                  type="button"
                  onClick={() => setOpenId(mod.id)}
                  aria-label={`View details for ${mod.name}`}
                  className="flex flex-1 cursor-pointer flex-col gap-3 p-4 text-left"
                >
                  <ArtPlaceholder seed={mod.id} label="Screenshot placeholder" className="aspect-video w-full" />
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill>{gameName(mod.gameId)}</Pill>
                    {state === "update-available" ? (
                      <Pill tone="primary" icon={ArrowUpCircle}>
                        Update available
                      </Pill>
                    ) : null}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">{mod.name}</h2>
                    <p className="text-sm text-muted-foreground">by {mod.author}</p>
                  </div>
                  <p className="line-clamp-2 text-muted-foreground">{mod.summary}</p>
                  <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Download className="size-4" aria-hidden /> {formatCount(mod.downloads)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ThumbsUp className="size-4" aria-hidden /> {mod.rating}%
                    </span>
                    <span>{formatBytes(mod.sizeBytes)}</span>
                    <span>v{latestVersion(mod)}</span>
                  </p>
                </button>
                <div className="flex items-center gap-2 border-t p-4">
                  <ModActions mod={mod} progress={progress[mod.id]} onInstall={start} onUninstall={requestUninstall} />
                  <FavoriteButton mod={mod} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={opened !== null} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          {opened ? (
            <div className="space-y-6">
              <SheetHeader className="pr-12 text-left">
                <div className="flex flex-wrap gap-2">
                  <Pill>{gameName(opened.gameId)}</Pill>
                  <SampleBadge>Sample listing</SampleBadge>
                </div>
                <SheetTitle className="font-display text-3xl">{opened.name}</SheetTitle>
                <SheetDescription className="text-base">
                  by {opened.author} · updated {formatDate(opened.updatedAt)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex items-center gap-2">
                <ModActions mod={opened} progress={progress[opened.id]} onInstall={start} onUninstall={requestUninstall} size="lg" />
                <FavoriteButton mod={opened} />
              </div>
              {library.installed[opened.id] ? (
                <p className="text-muted-foreground">
                  Installed version {library.installed[opened.id]?.version} (simulated) · latest{" "}
                  {latestVersion(opened)}
                </p>
              ) : null}

              <section aria-label="Screenshots">
                <h3 className="mb-3 text-lg font-semibold">Screenshots</h3>
                <div className="grid grid-cols-2 gap-3">
                  {Array.from({ length: opened.screenshotCount }, (_, index) => (
                    <ArtPlaceholder
                      key={index}
                      seed={`${opened.id}-${index}`}
                      label={`Placeholder ${index + 1}`}
                      className="aspect-video"
                    />
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-lg font-semibold">About</h3>
                <p className="text-muted-foreground">{opened.description}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {opened.tags.map((tag) => (
                    <Pill key={tag}>{tag}</Pill>
                  ))}
                </div>
              </section>

              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Downloads", formatCount(opened.downloads)],
                  ["Rating", `${opened.rating}% positive`],
                  ["Size", formatBytes(opened.sizeBytes)],
                  ["Latest", `v${latestVersion(opened)}`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border bg-secondary/40 p-3">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-lg font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>

              <section>
                <h3 className="mb-3 text-lg font-semibold">Versions & changelog</h3>
                <ol className="space-y-3">
                  {opened.versions.map((version, index) => (
                    <li key={version.version} className="rounded-xl border bg-secondary/30 p-4">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        v{version.version}
                        {index === 0 ? <Pill tone="primary">Latest</Pill> : null}
                        <span className="font-normal text-muted-foreground">
                          {formatDate(version.releasedAt)}
                        </span>
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                        {version.changelog.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="rounded-xl border bg-secondary/30 p-4">
                <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
                  <FolderOpen className="size-5 text-primary" aria-hidden /> Install location
                </h3>
                <p className="font-mono text-sm break-all text-muted-foreground">
                  /storage/emulated/0/{DEMO_GAMES.find((game) => game.id === opened.gameId)?.modFolder}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Simulated path. A native companion would write here only after you grant access to
                  that folder.
                </p>
              </section>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <AlertDialog open={uninstalling !== null} onOpenChange={(open) => !open && setUninstalling(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">Uninstall {uninstalling?.name}?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              This removes it from your simulated installed list. No game files are touched in demo
              mode.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className={buttonVariants({ variant: "outline" })}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => uninstalling && uninstall(uninstalling)}
            >
              Uninstall
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Boxes className="size-4" aria-hidden /> Data source: {provider.label}. Nexus Utility is not
        affiliated with mod.io.
      </p>
    </div>
  );
}