import { Link } from "@tanstack/react-router";
import {
  AppWindow,
  Boxes,
  Copy,
  Eraser,
  FolderOpen,
  Lock,
  PackageSearch,
  Play,
  Search,
  SearchX,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { APP_CATEGORIES, DEMO_APPS, type DemoApp } from "@/lib/nexus/apps";
import { formatBytes, formatDate } from "@/lib/nexus/format";
import { cn } from "@/lib/utils";

import { ArtPlaceholder, EmptyState, Notice, PageHeader, Pill, SampleBadge } from "./ui";

export interface AppFilters {
  q: string;
  category: string;
  app: string | null;
}

const NATIVE_ACTIONS = [
  { label: "Launch", icon: Play },
  { label: "Uninstall", icon: Trash2 },
  { label: "Clear cache", icon: Eraser },
];

function AppIcon({ app, className }: { app: DemoApp; className?: string }) {
  return (
    <ArtPlaceholder
      seed={app.packageName}
      label=""
      className={cn("size-16 shrink-0 rounded-2xl [&>span]:hidden", className)}
    />
  );
}

export function AppsPage({
  filters,
  onChange,
}: {
  filters: AppFilters;
  onChange: (patch: Partial<AppFilters>) => void;
}) {
  const [searchText, setSearchText] = useState(filters.q);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (document.activeElement !== searchRef.current) setSearchText(filters.q);
  }, [filters.q]);

  const needle = filters.q.trim().toLowerCase();
  const visible = DEMO_APPS.filter(
    (app) =>
      (filters.category === "all" || app.category === filters.category) &&
      (needle === "" ||
        app.name.toLowerCase().includes(needle) ||
        app.packageName.toLowerCase().includes(needle)),
  ).sort((a, b) => a.name.localeCompare(b.name));
  const opened = DEMO_APPS.find((app) => app.id === filters.app) ?? null;

  const copyPackage = async (app: DemoApp) => {
    try {
      await navigator.clipboard.writeText(app.packageName);
      toast.success("Package name copied", { description: app.packageName });
    } catch {
      toast.error("Couldn’t copy", { description: "This browser blocked clipboard access." });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Installed Apps"
        description="An app inventory with details and per-app actions."
        badge={<SampleBadge>Sample apps</SampleBadge>}
      />

      <Notice tone="warning" icon={Lock} title="Integration status: not connected">
        A browser can’t see, launch or uninstall the apps on your headset, so this list is sample
        data with made-up apps. A native Android companion would fill it from Android’s package
        manager and enable the actions marked “needs native app”.
      </Notice>

      <div className="panel flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            ref={searchRef}
            type="search"
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value);
              onChange({ q: event.target.value });
            }}
            placeholder="Search by app or package name"
            aria-label="Search apps"
            className="pl-12"
          />
        </div>
        <ToggleGroup
          type="single"
          value={filters.category}
          onValueChange={(category) => category && onChange({ category })}
          aria-label="Category"
          className="flex-wrap justify-start rounded-xl border border-input bg-secondary/40 p-1"
        >
          {["all", ...APP_CATEGORIES].map((category) => (
            <ToggleGroupItem
              key={category}
              value={category}
              className="h-10 rounded-lg px-4 text-base data-[state=on]:bg-primary/20 data-[state=on]:text-primary"
            >
              {category === "all" ? "All" : category}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No sample apps match"
          description="Try a different name or category."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearchText("");
                onChange({ q: "", category: "all" });
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3" aria-label="Sample apps">
          {visible.map((app) => (
            <li key={app.id}>
              <button
                type="button"
                onClick={() => onChange({ app: app.id })}
                className="panel flex w-full cursor-pointer items-center gap-4 p-4 text-left transition-shadow hover:shadow-glow"
              >
                <AppIcon app={app} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xl font-semibold">{app.name}</span>
                  <span className="block truncate font-mono text-sm text-muted-foreground">
                    {app.packageName}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                    <span>{app.category}</span>
                    <span>{formatBytes(app.sizeBytes)}</span>
                    <span>v{app.version}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <PackageSearch className="size-4" aria-hidden />
        {visible.length} of {DEMO_APPS.length} sample apps shown.
      </p>

      <Sheet open={opened !== null} onOpenChange={(open) => !open && onChange({ app: null })}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          {opened ? (
            <div className="space-y-6">
              <SheetHeader className="pr-12 text-left">
                <div className="flex items-center gap-4">
                  <AppIcon app={opened} className="size-20" />
                  <div className="min-w-0">
                    <SheetTitle className="font-display text-3xl">{opened.name}</SheetTitle>
                    <SheetDescription className="text-base">{opened.developer}</SheetDescription>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Pill icon={AppWindow}>{opened.category}</Pill>
                  <SampleBadge>Sample app</SampleBadge>
                </div>
              </SheetHeader>

              <p className="text-muted-foreground">{opened.description}</p>

              <div className="rounded-xl border bg-secondary/30 p-4">
                <p className="text-sm text-muted-foreground">Package name</p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="min-w-0 flex-1 font-mono text-lg break-all">{opened.packageName}</p>
                  <Button variant="outline" size="icon" aria-label="Copy package name" onClick={() => void copyPackage(opened)}>
                    <Copy />
                  </Button>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3">
                {[
                  ["Version", opened.version],
                  ["Size", formatBytes(opened.sizeBytes)],
                  ["Installed", formatDate(opened.installedAt)],
                  ["Last used", formatDate(opened.lastUsedAt)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border bg-secondary/40 p-3">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-lg font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>

              <section>
                <h3 className="mb-3 text-lg font-semibold">Available in this prototype</h3>
                <div className="grid gap-2">
                  {opened.folderId ? (
                    <Link
                      to="/files"
                      search={{ folder: opened.folderId }}
                      className={cn(buttonVariants({ variant: "outline" }), "justify-start")}
                    >
                      <FolderOpen /> Open sample folder
                    </Link>
                  ) : null}
                  {opened.moddable ? (
                    <Link
                      to="/mods"
                      search={{ game: opened.id }}
                      className={cn(buttonVariants({ variant: "outline" }), "justify-start")}
                    >
                      <Boxes /> Browse sample mods
                    </Link>
                  ) : null}
                  <Button variant="outline" className="justify-start" onClick={() => void copyPackage(opened)}>
                    <Copy /> Copy package name
                  </Button>
                </div>
              </section>

              <section>
                <h3 className="mb-1 text-lg font-semibold">Needs native app</h3>
                <p className="mb-3 text-muted-foreground">
                  These can’t be done from a web page. They stay disabled until a native companion is
                  connected.
                </p>
                <div className="grid gap-2">
                  {NATIVE_ACTIONS.map(({ label, icon: Icon }) => (
                    <Button key={label} variant="outline" disabled className="justify-start">
                      <Icon /> {label}
                      <Lock className="ml-auto" />
                    </Button>
                  ))}
                </div>
              </section>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}