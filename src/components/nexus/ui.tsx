import type { LucideIcon } from "lucide-react";
import {
  AppWindow,
  Archive,
  File,
  FileText,
  Film,
  Folder,
  FolderLock,
  FlaskConical,
  Image,
  Music,
} from "lucide-react";
import type { ReactNode } from "react";

import { fileTypeOf, type FsNode } from "@/lib/nexus/fs";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "primary" | "warning" | "success" | "danger";

const PILL_TONES: Record<Tone, string> = {
  neutral: "border-border bg-secondary text-secondary-foreground",
  primary: "border-primary/40 bg-primary/12 text-primary",
  warning: "border-warning/40 bg-warning/12 text-warning",
  success: "border-success/40 bg-success/12 text-success",
  danger: "border-destructive/50 bg-destructive/15 text-destructive",
};

export function Pill({
  tone = "neutral",
  icon: Icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold whitespace-nowrap",
        PILL_TONES[tone],
        className,
      )}
    >
      {Icon ? <Icon className="size-4" aria-hidden /> : null}
      {children}
    </span>
  );
}

/** Marks any block of made-up content so it is never mistaken for device data. */
export function SampleBadge({ children = "Sample data" }: { children?: ReactNode }) {
  return (
    <Pill tone="warning" icon={FlaskConical}>
      {children}
    </Pill>
  );
}

export function PageHeader({
  title,
  description,
  badge,
  actions,
}: {
  title: string;
  description: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold lg:text-4xl">{title}</h1>
          {badge}
        </div>
        <p className="mt-2 max-w-3xl text-lg text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("panel p-5 lg:p-6", className)}>
      {title ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold">{title}</h2>
            {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const NOTICE_TONES: Record<Tone, string> = {
  neutral: "border-border bg-secondary/50",
  primary: "border-primary/35 bg-primary/8",
  warning: "border-warning/40 bg-warning/8",
  success: "border-success/40 bg-success/8",
  danger: "border-destructive/50 bg-destructive/10",
};
const NOTICE_ICON: Record<Tone, string> = {
  neutral: "text-muted-foreground",
  primary: "text-primary",
  warning: "text-warning",
  success: "text-success",
  danger: "text-destructive",
};

export function Notice({
  tone = "neutral",
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex flex-wrap items-start gap-4 rounded-2xl border p-4 lg:p-5",
        NOTICE_TONES[tone],
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-6 shrink-0", NOTICE_ICON[tone])} aria-hidden />
      <div className="min-w-0 flex-1 basis-64">
        <p className="text-lg font-semibold">{title}</p>
        {children ? <div className="mt-1 text-muted-foreground">{children}</div> : null}
      </div>
      {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input px-6 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-secondary text-muted-foreground">
        <Icon className="size-8" aria-hidden />
      </span>
      <p className="text-xl font-semibold">{title}</p>
      <p className="max-w-md text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}

const FILE_ICONS: Record<ReturnType<typeof fileTypeOf>, LucideIcon> = {
  folder: Folder,
  image: Image,
  video: Film,
  audio: Music,
  archive: Archive,
  app: AppWindow,
  text: FileText,
  data: File,
};

export function FileIcon({ node, className }: { node: FsNode; className?: string }) {
  const Icon = node.restricted === true ? FolderLock : FILE_ICONS[fileTypeOf(node)];
  return (
    <Icon
      aria-hidden
      className={cn(
        "size-6 shrink-0",
        node.kind === "folder" ? "text-primary" : "text-muted-foreground",
        node.restricted === true && "text-warning",
        className,
      )}
    />
  );
}

/** Deterministic striped placeholder used wherever a real image would go. */
export function ArtPlaceholder({
  seed,
  label,
  className,
}: {
  seed: string;
  label: string;
  className?: string;
}) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  const angle = 100 + (hash % 80);
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative overflow-hidden rounded-xl bg-secondary", className)}
      style={{
        backgroundImage: `linear-gradient(${angle}deg, color-mix(in oklab, var(--primary) ${14 + (hash % 18)}%, var(--secondary)), var(--muted) 62%), repeating-linear-gradient(${angle + 90}deg, transparent 0 14px, oklch(1 0 0 / 4%) 14px 15px)`,
        backgroundBlendMode: "screen",
      }}
    >
      <span className="absolute bottom-2 left-2 rounded-md bg-background/70 px-2 py-0.5 text-xs font-semibold text-muted-foreground">
        {label}
      </span>
    </div>
  );
}