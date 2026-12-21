import { Link } from "@tanstack/react-router";
import {
  AppWindow,
  Boxes,
  CircleHelp,
  FlaskConical,
  FolderOpen,
  Glasses,
  HardDrive,
  Home,
  Monitor,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Star,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { favoriteFoldersStore, toggleFavoriteFolder } from "@/lib/nexus/favorites";
import { formatBytes } from "@/lib/nexus/format";
import { fsStore, pathOf } from "@/lib/nexus/fs";
import { settingsStore, updateSettings } from "@/lib/nexus/settings";
import { DEMO_STORAGE_TOTAL, DEMO_STORAGE_USED } from "@/lib/nexus/storage";
import { hydrateAllStores, useStore, useStoresHydrated } from "@/lib/nexus/store";

import { FolderPickerDialog } from "./folder-tree";
import { GlobalSearch } from "./global-search";
import { OnboardingDialog } from "./onboarding";

const NAV: { to: "/" | "/mods" | "/files" | "/apps" | "/security" | "/settings"; label: string; short: string; icon: LucideIcon }[] = [
  { to: "/", label: "Home", short: "Home", icon: Home },
  { to: "/mods", label: "mod.io Mods", short: "Mods", icon: Boxes },
  { to: "/files", label: "Files", short: "Files", icon: FolderOpen },
  { to: "/apps", label: "Installed Apps", short: "Apps", icon: AppWindow },
  { to: "/security", label: "Security", short: "Security", icon: ShieldCheck },
  { to: "/settings", label: "Settings", short: "Settings", icon: Settings },
];

type BrowserMode = { label: string; icon: LucideIcon };
const UNKNOWN_MODE: BrowserMode = { label: "Web browser", icon: Monitor };

function detectMode(): BrowserMode {
  const ua = navigator.userAgent;
  if (/OculusBrowser|Quest/i.test(ua)) return { label: "Quest Browser", icon: Glasses };
  if (/Mobi|Android|iPhone|iPad/i.test(ua)) return { label: "Mobile browser", icon: Smartphone };
  return { label: "Desktop browser", icon: Monitor };
}

function Logo() {
  return (
    <svg viewBox="0 0 64 64" className="size-11 shrink-0" aria-hidden>
      <rect width="64" height="64" rx="16" className="fill-primary/15" />
      <path
        d="M20 46V18l24 28V18"
        fill="none"
        className="stroke-primary"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FavoritesSection() {
  const fs = useStore(fsStore);
  const favorites = useStore(favoriteFoldersStore);
  const [picking, setPicking] = useState(false);
  const existing = favorites.filter((id) => fs.nodes[id]);

  return (
    <section aria-labelledby="favorites-heading" className="mt-6 flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 px-3">
        <h2
          id="favorites-heading"
          className="font-sans text-sm font-bold tracking-widest text-muted-foreground uppercase"
        >
          Favorites
        </h2>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Add favorite folder"
          onClick={() => setPicking(true)}
        >
          <Plus />
        </Button>
      </div>
      {existing.length === 0 ? (
        <p className="mt-2 px-3 text-sm text-muted-foreground">
          No favorite folders yet. Use + to pin one.
        </p>
      ) : (
        <ul className="mt-2 space-y-1 overflow-y-auto pr-1">
          {existing.map((id) => {
            const node = fs.nodes[id];
            if (!node) return null;
            return (
              <li key={id} className="group flex items-center gap-1">
                <Link
                  to="/files"
                  search={{ folder: id }}
                  title={pathOf(fs, id)}
                  className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                >
                  <Star className="size-5 shrink-0 fill-primary/30 text-primary" aria-hidden />
                  <span className="truncate">{node.name}</span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${node.name} from favorites`}
                  className="text-muted-foreground"
                  onClick={() => toggleFavoriteFolder(id)}
                >
                  <X />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <FolderPickerDialog
        open={picking}
        onOpenChange={setPicking}
        fs={fs}
        title="Add a favorite folder"
        description="Pick a folder from the demo filesystem to pin to the side rail."
        confirmLabel="Add to favorites"
        onPick={(id) => {
          if (!favoriteFoldersStore.get().includes(id)) toggleFavoriteFolder(id);
        }}
      />
    </section>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const settings = useStore(settingsStore);
  const hydrated = useStoresHydrated();
  const [mode, setMode] = useState<BrowserMode>(UNKNOWN_MODE);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    hydrateAllStores();
    setMode(detectMode());
    if (!settingsStore.get().onboardingSeen) setHelpOpen(true);
  }, []);

  // Appearance and comfort settings are applied as attributes on <html>.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset["theme"] = settings.theme;
    root.dataset["accent"] = settings.accent;
    root.dataset["contrast"] = settings.highContrast ? "high" : "normal";
    root.dataset["reducedMotion"] = String(settings.reducedMotion);
    root.style.setProperty("--ui-scale", String(settings.uiScale));
  }, [settings]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const closeHelp = (open: boolean) => {
    setHelpOpen(open);
    if (!open) updateSettings({ onboardingSeen: true });
  };
  const usedPercent = Math.round((DEMO_STORAGE_USED / DEMO_STORAGE_TOTAL) * 100);
  const ModeIcon = mode.icon;

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-4 md:flex xl:w-72">
        <Link to="/" className="mb-6 flex items-center gap-3 rounded-xl p-1">
          <Logo />
          <span className="min-w-0">
            <span className="block font-display text-xl leading-tight font-semibold">
              Nexus Utility
            </span>
            <span className="block text-sm text-muted-foreground">VR utility hub</span>
          </span>
        </Link>
        <nav aria-label="Sections">
          <ul className="space-y-1.5">
            {NAV.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  activeOptions={{ exact: to === "/", includeSearch: false }}
                  className="flex min-h-14 items-center gap-3.5 rounded-xl border border-transparent px-4 text-lg font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  activeProps={{
                    className:
                      "border-primary/40! bg-primary/15! text-primary! font-semibold shadow-glow",
                    "aria-current": "page",
                  }}
                >
                  <Icon className="size-6 shrink-0" aria-hidden />
                  <span className="truncate">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <FavoritesSection />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-background/85 px-4 py-3 backdrop-blur-md lg:px-8">
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Demo mode: what does this mean?"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-warning/50 bg-warning/12 px-4 font-bold text-warning hover:bg-warning/20"
          >
            <FlaskConical className="size-5" aria-hidden />
            Demo mode
          </button>
          <span
            className="inline-flex min-h-11 items-center gap-2 rounded-full border bg-secondary/60 px-4 font-medium"
            title="Detected from this browser. Web prototype, not a native app."
          >
            <ModeIcon className="size-5 text-primary" aria-hidden />
            <span data-testid="browser-mode">{mode.label}</span>
            <span className="hidden text-muted-foreground sm:inline">· web prototype</span>
          </span>
          <Link
            to="/"
            className="hidden min-h-11 items-center gap-3 rounded-full border bg-secondary/60 px-4 font-medium hover:bg-accent lg:inline-flex"
            title="Sample storage figures. A web page can't read device storage."
          >
            <HardDrive className="size-5 text-primary" aria-hidden />
            <span>
              {formatBytes(DEMO_STORAGE_USED)} of {formatBytes(DEMO_STORAGE_TOTAL)}
            </span>
            <span
              className="h-2 w-20 overflow-hidden rounded-full bg-background"
              role="img"
              aria-label={`${usedPercent}% used (sample)`}
            >
              <span className="block h-full bg-primary" style={{ width: `${usedPercent}%` }} />
            </span>
            <span className="text-sm text-warning">sample</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setSearchOpen(true)}
              className="justify-start gap-3 text-muted-foreground sm:w-56 xl:w-72"
              aria-label="Search"
            >
              <Search />
              <span className="hidden sm:inline">Search demo data…</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Help and browser limitations"
              onClick={() => setHelpOpen(true)}
            >
              <CircleHelp />
            </Button>
          </div>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[110rem] flex-1 px-4 pt-6 pb-28 outline-hidden md:pb-10 lg:px-8 lg:pt-8"
          aria-busy={!hydrated}
        >
          {children}
        </main>
      </div>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-sidebar/95 backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-6">
          {NAV.map(({ to, short, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: to === "/", includeSearch: false }}
                className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground"
                activeProps={{ className: "text-primary!", "aria-current": "page" }}
              >
                <Icon className="size-6" aria-hidden />
                {short}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <OnboardingDialog open={helpOpen} onOpenChange={closeHelp} />
    </div>
  );
}