import { createFileRoute, Link } from "@tanstack/react-router";
import { Boxes, FolderOpen, FolderPlus, ShieldOff, ShieldCheck, Star, AppWindow } from "lucide-react";

import { EmptyState, FileIcon, PageHeader, Panel, Pill, SampleBadge } from "@/components/nexus/ui";
import { buttonVariants } from "@/components/ui/button";
import { favoriteFoldersStore } from "@/lib/nexus/favorites";
import { formatBytes, formatDate } from "@/lib/nexus/format";
import { ROOT_ID, fsStore, isRestricted, pathOf } from "@/lib/nexus/fs";
import { DEMO_MODS, modLibraryStore } from "@/lib/nexus/mods";
import {
  DEMO_STORAGE_FREE,
  DEMO_STORAGE_SEGMENTS,
  DEMO_STORAGE_TOTAL,
  DEMO_STORAGE_USED,
} from "@/lib/nexus/storage";
import { useStore } from "@/lib/nexus/store";
import { cn } from "@/lib/utils";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nexus Utility — VR utility hub for Meta Quest" },
      {
        name: "description",
        content:
          "Dashboard for the Nexus Utility prototype: sample storage, quick actions, recent files, mods and security status.",
      },
      { property: "og:title", content: "Nexus Utility — VR utility hub for Meta Quest" },
      {
        property: "og:description",
        content: "A VR-first web prototype for files, mods, apps and security, in honest demo mode.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

const SEGMENT_BG = {
  "chart-1": "bg-chart-1",
  "chart-2": "bg-chart-2",
  "chart-3": "bg-chart-3",
  "chart-4": "bg-chart-4",
  "chart-5": "bg-chart-5",
} as const;

const QUICK = [
  { to: "/files", label: "Browse files", icon: FolderOpen },
  { to: "/mods", label: "Discover mods", icon: Boxes },
  { to: "/apps", label: "View apps", icon: AppWindow },
  { to: "/security", label: "Scan preview", icon: ShieldCheck },
] as const;

function HomePage() {
  const fs = useStore(fsStore);
  const favorites = useStore(favoriteFoldersStore);
  const library = useStore(modLibraryStore);

  const recentFiles = Object.values(fs.nodes)
    .filter((node) => node.kind === "file" && !isRestricted(fs, node.id))
    .sort((a, b) => b.modified - a.modified)
    .slice(0, 6);
  const favoriteNodes = favorites.flatMap((id) => (fs.nodes[id] ? [fs.nodes[id]] : []));
  const recentMods = DEMO_MODS.flatMap((mod) => {
    const installed = library.installed[mod.id];
    return installed ? [{ mod, installed }] : [];
  })
    .sort((a, b) => b.installed.installedAt - a.installed.installedAt)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Home"
        description="Your headset at a glance. Everything here is sample data until a native companion is connected."
      />

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel
          title="Storage"
          description="Illustrative figures. A web page can’t read your headset’s storage."
          action={<SampleBadge>Demo data</SampleBadge>}
          className="xl:col-span-2"
        >
          <p className="font-display text-4xl font-semibold">
            {formatBytes(DEMO_STORAGE_USED)}{" "}
            <span className="text-xl font-normal text-muted-foreground">
              of {formatBytes(DEMO_STORAGE_TOTAL)} used · {formatBytes(DEMO_STORAGE_FREE)} free
            </span>
          </p>
          <div
            className="mt-4 flex h-6 overflow-hidden rounded-full bg-secondary"
            role="img"
            aria-label="Sample storage usage by category"
          >
            {DEMO_STORAGE_SEGMENTS.map((segment) => (
              <span
                key={segment.id}
                className={cn("h-full border-r-2 border-card", SEGMENT_BG[segment.token])}
                style={{ width: `${(segment.bytes / DEMO_STORAGE_TOTAL) * 100}%` }}
              />
            ))}
          </div>
          <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_STORAGE_SEGMENTS.map((segment) => (
              <li key={segment.id} className="flex items-center gap-2.5">
                <span className={cn("size-3.5 shrink-0 rounded-full", SEGMENT_BG[segment.token])} />
                <span className="min-w-0 flex-1 truncate">{segment.label}</span>
                <span className="text-muted-foreground">{formatBytes(segment.bytes)}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Security status">
          <div className="flex items-start gap-3">
            <ShieldOff className="size-9 shrink-0 text-destructive" aria-hidden />
            <div>
              <p className="text-xl font-semibold">Scanner not connected</p>
              <p className="mt-1 text-muted-foreground">
                No antivirus engine is connected, so nothing has been scanned and nothing here is
                verified as safe.
              </p>
            </div>
          </div>
          <Link to="/security" className={cn(buttonVariants({ variant: "outline" }), "mt-4 w-full")}>
            Open Security
          </Link>
        </Panel>
      </div>

      <Panel title="Quick actions">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUICK.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-24 flex-col items-start justify-between gap-3 rounded-2xl border bg-secondary/40 p-4 text-lg font-semibold transition-shadow hover:bg-accent hover:shadow-glow"
            >
              <Icon className="size-8 text-primary" aria-hidden />
              {label}
            </Link>
          ))}
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="Recent files" action={<SampleBadge>Demo files</SampleBadge>}>
          <ul className="space-y-1">
            {recentFiles.map((node) => (
              <li key={node.id}>
                <Link
                  to="/files"
                  search={{ folder: node.parentId ?? ROOT_ID }}
                  className="flex min-h-14 items-center gap-3 rounded-xl px-2 hover:bg-accent"
                >
                  <FileIcon node={node} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{node.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {formatDate(node.modified)} · {formatBytes(node.size)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Favorite locations">
          {favoriteNodes.length === 0 ? (
            <EmptyState
              icon={FolderPlus}
              title="No favorites yet"
              description="Open a folder in Files and choose “Add to favorites”."
            />
          ) : (
            <ul className="space-y-1">
              {favoriteNodes.map((node) => (
                <li key={node.id}>
                  <Link
                    to="/files"
                    search={{ folder: node.id }}
                    className="flex min-h-14 items-center gap-3 rounded-xl px-2 hover:bg-accent"
                  >
                    <Star className="size-6 shrink-0 fill-primary/30 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{node.name}</span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">
                        {pathOf(fs, node.id)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recently installed mods" action={<SampleBadge>Simulated</SampleBadge>}>
          {recentMods.length === 0 ? (
            <EmptyState icon={Boxes} title="No mods installed" description="Try a simulated install from the Mods screen." />
          ) : (
            <ul className="space-y-1">
              {recentMods.map(({ mod, installed }) => (
                <li key={mod.id}>
                  <Link
                    to="/mods"
                    search={{ q: mod.name }}
                    className="flex min-h-14 items-center gap-3 rounded-xl px-2 hover:bg-accent"
                  >
                    <Boxes className="size-6 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{mod.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        v{installed.version} · {formatDate(installed.installedAt)}
                      </span>
                    </span>
                    <Pill>Demo</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}