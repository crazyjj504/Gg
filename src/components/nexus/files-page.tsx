import {
  ArrowDownAZ,
  ArrowUpAZ,
  ChevronRight,
  Copy,
  Download,
  Ellipsis,
  FolderInput,
  FolderLock,
  FolderOpen,
  FolderPlus,
  FolderSearch,
  FolderTree as FolderTreeIcon,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { favoriteFoldersStore, toggleFavoriteFolder } from "@/lib/nexus/favorites";
import { formatBytes, formatDate } from "@/lib/nexus/format";
import {
  FsError,
  ROOT_ID,
  addFile,
  ancestorsOf,
  childrenOf,
  copyNodes,
  createFolder,
  deleteNodes,
  descendantsOf,
  fileTypeOf,
  fsStore,
  isRestricted,
  moveNodes,
  pathOf,
  renameNode,
  sizeOf,
  type FsNode,
  type FsState,
} from "@/lib/nexus/fs";
import { settingsStore, type FileSort, type FileView } from "@/lib/nexus/settings";
import { newId, useStore } from "@/lib/nexus/store";
import { cn } from "@/lib/utils";

import { FolderPickerDialog, FolderTree } from "./folder-tree";
import { EmptyState, FileIcon, Notice, PageHeader, SampleBadge } from "./ui";

type DialogState =
  | { type: "new-folder" }
  | { type: "rename"; id: string }
  | { type: "delete"; ids: string[] }
  | { type: "pick"; mode: "copy" | "move"; ids: string[] }
  | { type: "confirm-move"; ids: string[]; destinationId: string }
  | null;

interface ItemAction {
  label: string;
  icon: LucideIcon;
  run: () => void;
  destructive?: boolean;
  separatorBefore?: boolean;
}

const SORT_LABELS: Record<FileSort, string> = {
  name: "Name",
  modified: "Date modified",
  size: "Size",
  type: "Type",
};

/** Contents of files picked in this session; never persisted. */
const sessionFiles = new Map<string, File>();

function describe(fs: FsState, ids: string[]): string {
  const first = ids[0] === undefined ? undefined : fs.nodes[ids[0]];
  if (ids.length === 1 && first) return `“${first.name}”`;
  return `${ids.length} items`;
}

function NameDialog({
  open,
  title,
  description,
  initial,
  submitLabel,
  onSubmit,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  initial: string;
  submitLabel: string;
  /** Returns an error message, or null on success. */
  onSubmit: (name: string) => string | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setName(initial);
      setError(null);
    }
  }, [open, initial]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = onSubmit(name);
    if (problem === null) onClose();
    else setError(problem);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle className="text-2xl">{title}</DialogTitle>
            <DialogDescription className="text-base">{description}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="fs-name" className="text-base">
              Name
            </Label>
            <Input
              id="fs-name"
              value={name}
              autoFocus
              autoComplete="off"
              aria-invalid={error !== null}
              aria-describedby={error ? "fs-name-error" : undefined}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
            />
            {error ? (
              <p id="fs-name-error" role="alert" className="font-medium text-destructive">
                {error}
              </p>
            ) : null}
          </div>
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ActionMenuItems({
  actions,
  Item,
  Separator,
}: {
  actions: ItemAction[];
  Item: typeof DropdownMenuItem | typeof ContextMenuItem;
  Separator: typeof DropdownMenuSeparator | typeof ContextMenuSeparator;
}) {
  return (
    <>
      {actions.map((action) => (
        <div key={action.label}>
          {action.separatorBefore ? <Separator /> : null}
          <Item
            onSelect={action.run}
            className={cn(action.destructive && "text-destructive focus:text-destructive")}
          >
            <action.icon className="size-5" aria-hidden />
            {action.label}
          </Item>
        </div>
      ))}
    </>
  );
}

export function FilesPage({
  folderId,
  onNavigate,
}: {
  folderId: string;
  onNavigate: (id: string) => void;
}) {
  const fs = useStore(fsStore);
  const settings = useStore(settingsStore);
  const favorites = useStore(favoriteFoldersStore);

  const [selection, setSelection] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [viewOverride, setViewOverride] = useState<FileView | null>(null);
  const [sortOverride, setSortOverride] = useState<FileSort | null>(null);
  const [descOverride, setDescOverride] = useState<boolean | null>(null);
  const [treeOverride, setTreeOverride] = useState<boolean | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [refreshing, setRefreshing] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  const view = viewOverride ?? settings.fileView;
  const sort = sortOverride ?? settings.fileSort;
  const descending = descOverride ?? settings.fileSortDescending;
  const showTree = treeOverride ?? settings.showFolderTree;

  const requested = fs.nodes[folderId];
  const current =
    requested?.kind === "file" && requested.parentId !== null
      ? fs.nodes[requested.parentId]
      : requested;
  const currentId = current?.id ?? ROOT_ID;
  const restricted = current ? isRestricted(fs, current.id) : false;

  useEffect(() => {
    setSelection([]);
    setQuery("");
  }, [currentId]);

  // Drop selected ids that no longer exist (after a delete or move).
  useEffect(() => {
    setSelection((prev) => {
      const kept = prev.filter((id) => fs.nodes[id]);
      return kept.length === prev.length ? prev : kept;
    });
  }, [fs]);

  const items = useMemo(() => {
    if (!current || restricted) return [];
    const needle = query.trim().toLowerCase();
    const pool =
      needle === ""
        ? childrenOf(fs, current.id)
        : descendantsOf(fs, current.id).filter(
            (node) => node.name.toLowerCase().includes(needle) && !isRestricted(fs, node.id),
          );
    const direction = descending ? -1 : 1;
    return [...pool].sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      let diff = 0;
      if (sort === "modified") diff = a.modified - b.modified;
      else if (sort === "size") diff = sizeOf(fs, a.id) - sizeOf(fs, b.id);
      else if (sort === "type") diff = fileTypeOf(a).localeCompare(fileTypeOf(b));
      if (diff === 0) diff = a.name.localeCompare(b.name);
      return diff * direction;
    });
  }, [fs, current, restricted, query, sort, descending]);

  /** Runs a demo-filesystem change and reports the outcome. Returns an error message or null. */
  const apply = (change: (state: FsState) => FsState, success: string): string | null => {
    try {
      fsStore.set(change(fsStore.get()));
      toast.success(success, { description: "Demo filesystem only. Nothing on your device changed." });
      return null;
    } catch (error) {
      if (error instanceof FsError) return error.message;
      throw error;
    }
  };
  const applyOrToast = (change: (state: FsState) => FsState, success: string) => {
    const problem = apply(change, success);
    if (problem !== null) toast.error(problem);
  };

  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      toast.info("Folder reloaded", { description: "Re-read from the demo filesystem." });
    }, 500);
  };

  const download = (ids: string[]) => {
    let downloaded = 0;
    for (const id of ids) {
      const file = sessionFiles.get(id);
      const node = fs.nodes[id];
      if (!file || !node) continue;
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = node.name;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      downloaded += 1;
    }
    const skipped = ids.length - downloaded;
    if (downloaded > 0) toast.success(`Downloading ${downloaded} file${downloaded === 1 ? "" : "s"}`);
    if (skipped > 0) {
      toast.info(
        skipped === 1 ? "Nothing to download for that item" : `Nothing to download for ${skipped} items`,
        {
          description:
            "Sample files have no real contents. Only files you added in this session can be downloaded.",
        },
      );
    }
  };

  const upload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let added = 0;
    for (const file of Array.from(files)) {
      const id = newId("up");
      const problem = (() => {
        try {
          fsStore.set(addFile(fsStore.get(), currentId, { name: file.name, size: file.size }, id, Date.now()));
          return null;
        } catch (error) {
          if (error instanceof FsError) return error.message;
          throw error;
        }
      })();
      if (problem === null) {
        sessionFiles.set(id, file);
        added += 1;
      } else toast.error(`${file.name}: ${problem}`);
    }
    if (added > 0) {
      toast.success(`Added ${added} file${added === 1 ? "" : "s"} to the demo folder`, {
        description: "Kept in this browser session only. Nothing was written to your headset.",
      });
    }
  };

  const doMove = (ids: string[], destinationId: string) =>
    applyOrToast(
      (state) => moveNodes(state, ids, destinationId, Date.now()),
      `Moved ${describe(fs, ids)} to ${fs.nodes[destinationId]?.name ?? "folder"}`,
    );

  const actionsFor = (node: FsNode): ItemAction[] => {
    const actions: ItemAction[] = [];
    if (node.kind === "folder") {
      actions.push({ label: "Open", icon: FolderOpen, run: () => onNavigate(node.id) });
      if (node.restricted !== true) {
        actions.push({
          label: favorites.includes(node.id) ? "Remove from favorites" : "Add to favorites",
          icon: Star,
          run: () => toggleFavoriteFolder(node.id),
        });
      }
    } else {
      actions.push({ label: "Download", icon: Download, run: () => download([node.id]) });
    }
    if (node.restricted === true) return actions;
    actions.push({
      label: "Copy to…",
      icon: Copy,
      run: () => setDialog({ type: "pick", mode: "copy", ids: [node.id] }),
      separatorBefore: true,
    });
    if (node.locked !== true) {
      actions.push(
        {
          label: "Move to…",
          icon: FolderInput,
          run: () => setDialog({ type: "pick", mode: "move", ids: [node.id] }),
        },
        { label: "Rename", icon: Pencil, run: () => setDialog({ type: "rename", id: node.id }) },
        {
          label: "Delete",
          icon: Trash2,
          run: () => setDialog({ type: "delete", ids: [node.id] }),
          destructive: true,
          separatorBefore: true,
        },
      );
    }
    return actions;
  };

  const toggleSelected = (id: string) =>
    setSelection((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const selectable = items.filter((node) => node.restricted !== true);
  const allSelected = selectable.length > 0 && selectable.every((node) => selection.includes(node.id));
  const selectedNodes = selection.flatMap((id) => (fs.nodes[id] ? [fs.nodes[id]] : []));
  const selectionLocked = selectedNodes.some((node) => node.locked === true);
  const singleSelected = selectedNodes.length === 1 ? selectedNodes[0] : undefined;

  const openItem = (node: FsNode) => {
    if (node.kind === "folder") onNavigate(node.id);
    else toggleSelected(node.id);
  };

  if (!current) {
    return (
      <div className="space-y-6">
        <PageHeader title="Files" description="Explore the demo filesystem." badge={<SampleBadge>Demo filesystem</SampleBadge>} />
        <EmptyState
          icon={FolderSearch}
          title="That folder isn’t here anymore"
          description="It may have been moved or deleted in the demo filesystem."
          action={<Button onClick={() => onNavigate(ROOT_ID)}>Go to internal storage</Button>}
        />
      </div>
    );
  }

  const crumbs = ancestorsOf(fs, current.id);
  const isFavorite = favorites.includes(current.id);
  const renameTarget = dialog?.type === "rename" ? fs.nodes[dialog.id] : undefined;
  const deleteIds = dialog?.type === "delete" ? dialog.ids : [];
  const deleteCount = deleteIds.reduce((sum, id) => sum + 1 + descendantsOf(fs, id).length, 0);

  const itemRow = (node: FsNode): ReactNode => {
    const selected = selection.includes(node.id);
    const actions = actionsFor(node);
    const sub = query.trim() !== "" ? pathOf(fs, node.parentId ?? ROOT_ID) : null;
    const menuButton = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${node.name}`}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <ActionMenuItems actions={actions} Item={DropdownMenuItem} Separator={DropdownMenuSeparator} />
        </DropdownMenuContent>
      </DropdownMenu>
    );
    const checkbox = (
      <Checkbox
        checked={selected}
        disabled={node.restricted === true}
        onCheckedChange={() => toggleSelected(node.id)}
        aria-label={`Select ${node.name}`}
        className="size-7 rounded-md [&_svg]:size-5"
      />
    );
    const meta =
      node.restricted === true
        ? "Protected by Android"
        : node.kind === "folder"
          ? `${childrenOf(fs, node.id).length} items`
          : formatBytes(node.size);

    return (
      <ContextMenu key={node.id}>
        <ContextMenuTrigger asChild>
          {view === "list" ? (
            <li
              data-selected={selected}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-transparent px-2 py-1 hover:bg-accent/50 data-[selected=true]:border-primary/40 data-[selected=true]:bg-primary/10 lg:grid-cols-[auto_minmax(0,1fr)_9rem_7rem_auto]"
            >
              <span className="grid size-12 place-items-center">{checkbox}</span>
              <button
                type="button"
                onClick={() => openItem(node)}
                className="flex min-h-14 min-w-0 cursor-pointer items-center gap-3.5 rounded-lg px-2 text-left"
              >
                <FileIcon node={node} className="size-7" />
                <span className="min-w-0">
                  <span className="block truncate text-lg font-medium">{node.name}</span>
                  <span className="block truncate text-sm text-muted-foreground lg:hidden">
                    {meta} · {formatDate(node.modified)}
                  </span>
                  {sub ? (
                    <span className="hidden truncate font-mono text-xs text-muted-foreground lg:block">
                      {sub}
                    </span>
                  ) : null}
                </span>
              </button>
              <span className="hidden text-muted-foreground lg:block">{formatDate(node.modified)}</span>
              <span className="hidden text-muted-foreground lg:block">{meta}</span>
              {menuButton}
            </li>
          ) : (
            <li
              data-selected={selected}
              className="relative flex flex-col rounded-2xl border bg-secondary/30 hover:bg-accent/50 data-[selected=true]:border-primary/50 data-[selected=true]:bg-primary/10"
            >
              <div className="flex items-center justify-between p-1.5">
                <span className="grid size-12 place-items-center">{checkbox}</span>
                {menuButton}
              </div>
              <button
                type="button"
                onClick={() => openItem(node)}
                className="flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-2 rounded-xl px-3 pb-4 text-center"
              >
                <FileIcon node={node} className="size-14" />
                <span className="line-clamp-2 w-full font-medium break-words">{node.name}</span>
                <span className="text-sm text-muted-foreground">{meta}</span>
              </button>
            </li>
          )}
        </ContextMenuTrigger>
        <ContextMenuContent className="min-w-56">
          <ActionMenuItems actions={actions} Item={ContextMenuItem} Separator={ContextMenuSeparator} />
        </ContextMenuContent>
      </ContextMenu>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Files"
        description="A working file explorer over a simulated Quest storage layout."
        badge={<SampleBadge>Demo filesystem</SampleBadge>}
      />

      <Notice tone="warning" icon={Lock} title="These are simulated paths, not your headset’s storage">
        A web app in Quest Browser is sandboxed: it can’t browse Android paths like{" "}
        <span className="font-mono text-sm">/storage/emulated/0</span> or protected app and game
        folders, and it has no root access. Changes here affect the demo only. Real, permission-scoped
        access needs a native Android companion app, which isn’t built yet.
      </Notice>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
        {showTree ? (
          <aside className="panel hidden max-h-[75dvh] self-start overflow-y-auto p-3 xl:block" aria-label="Folder tree">
            <FolderTree fs={fs} selectedId={current.id} onSelect={onNavigate} />
          </aside>
        ) : null}

        <section className={cn("panel min-w-0 p-4 lg:p-5", !showTree && "xl:col-span-2")}>
          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label="Breadcrumb" className="min-w-0 flex-1 basis-72">
              <ol className="flex flex-wrap items-center gap-1">
                {crumbs.map((crumb, index) => (
                  <li key={crumb.id} className="flex min-w-0 items-center gap-1">
                    {index > 0 ? (
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    ) : null}
                    {index === crumbs.length - 1 ? (
                      <span aria-current="page" className="truncate rounded-lg px-2.5 py-2 text-lg font-semibold">
                        {crumb.id === ROOT_ID ? "Internal storage" : crumb.name}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate(crumb.id)}
                        className="min-h-11 cursor-pointer truncate rounded-lg px-2.5 text-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        {crumb.id === ROOT_ID ? "Internal storage" : crumb.name}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
              <p className="truncate px-2.5 font-mono text-sm text-muted-foreground" data-testid="current-path">
                {pathOf(fs, current.id)} <span className="text-warning">(simulated)</span>
              </p>
            </nav>
            {!restricted ? (
              <Button
                variant="outline"
                aria-pressed={isFavorite}
                onClick={() => toggleFavoriteFolder(current.id)}
              >
                <Star className={cn(isFavorite && "fill-primary text-primary")} />
                {isFavorite ? "Favorited" : "Add to favorites"}
              </Button>
            ) : null}
          </div>

          {restricted ? (
            <div className="mt-5">
              <EmptyState
                icon={FolderLock}
                title="Restricted by Android"
                description="Android/data holds other apps’ private files. A web app can’t open it, and Android keeps it protected from other apps too. This entry is a placeholder to show where it sits. Nexus Utility never bypasses this."
                action={
                  <Button variant="outline" onClick={() => onNavigate(current.parentId ?? ROOT_ID)}>
                    Go back
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button onClick={() => setDialog({ type: "new-folder" })}>
                  <FolderPlus /> New folder
                </Button>
                <Button variant="outline" onClick={() => uploadRef.current?.click()}>
                  <Upload /> Upload
                </Button>
                <input
                  ref={uploadRef}
                  type="file"
                  multiple
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Choose files to add"
                  onChange={(event) => {
                    upload(event.target.files);
                    event.target.value = "";
                  }}
                />
                <Button variant="outline" onClick={refresh} disabled={refreshing}>
                  <RefreshCw className={cn(refreshing && "animate-spin")} /> Refresh
                </Button>
                <div className="relative min-w-48 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={`Search in ${current.id === ROOT_ID ? "internal storage" : current.name}`}
                    aria-label="Search in this folder"
                    className="pl-12"
                  />
                </div>
                <div className="w-48">
                  <Select value={sort} onValueChange={(value) => setSortOverride(value as FileSort)}>
                    <SelectTrigger aria-label="Sort by">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(SORT_LABELS) as FileSort[]).map((key) => (
                        <SelectItem key={key} value={key}>
                          {SORT_LABELS[key]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={descending ? "Sorted descending. Switch to ascending" : "Sorted ascending. Switch to descending"}
                  onClick={() => setDescOverride(!descending)}
                >
                  {descending ? <ArrowUpAZ /> : <ArrowDownAZ />}
                </Button>
                <ToggleGroup
                  type="single"
                  value={view}
                  onValueChange={(value) => value && setViewOverride(value as FileView)}
                  aria-label="View"
                  className="rounded-xl border border-input bg-secondary/40 p-1"
                >
                  <ToggleGroupItem value="list" aria-label="List view" className="size-10 rounded-lg data-[state=on]:bg-primary/20 data-[state=on]:text-primary">
                    <List className="size-5" />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="grid" aria-label="Grid view" className="size-10 rounded-lg data-[state=on]:bg-primary/20 data-[state=on]:text-primary">
                    <LayoutGrid className="size-5" />
                  </ToggleGroupItem>
                </ToggleGroup>
                <Button
                  variant="outline"
                  size="icon"
                  className="hidden xl:inline-flex"
                  aria-pressed={showTree}
                  aria-label={showTree ? "Hide folder tree" : "Show folder tree"}
                  onClick={() => setTreeOverride(!showTree)}
                >
                  <FolderTreeIcon />
                </Button>
              </div>

              <div
                className="mt-3 flex min-h-14 flex-wrap items-center gap-2 rounded-xl border bg-background/50 px-2 py-1.5"
                role="toolbar"
                aria-label="Selection"
              >
                <label className="flex min-h-11 cursor-pointer items-center gap-3 px-2">
                  <Checkbox
                    checked={allSelected}
                    disabled={selectable.length === 0}
                    onCheckedChange={(checked) =>
                      setSelection(checked === true ? selectable.map((node) => node.id) : [])
                    }
                    className="size-7 rounded-md [&_svg]:size-5"
                  />
                  <span className="font-medium" aria-live="polite">
                    {selection.length === 0 ? "Select all" : `${selection.length} selected`}
                  </span>
                </label>
                {selection.length > 0 ? (
                  <div className="ml-auto flex flex-wrap items-center gap-1.5">
                    {singleSelected && singleSelected.locked !== true ? (
                      <Button variant="ghost" size="sm" onClick={() => setDialog({ type: "rename", id: singleSelected.id })}>
                        <Pencil /> Rename
                      </Button>
                    ) : null}
                    <Button variant="ghost" size="sm" onClick={() => setDialog({ type: "pick", mode: "copy", ids: selection })}>
                      <Copy /> Copy to…
                    </Button>
                    {!selectionLocked ? (
                      <Button variant="ghost" size="sm" onClick={() => setDialog({ type: "pick", mode: "move", ids: selection })}>
                        <FolderInput /> Move to…
                      </Button>
                    ) : null}
                    <Button variant="ghost" size="sm" onClick={() => download(selection)}>
                      <Download /> Download
                    </Button>
                    {!selectionLocked ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDialog({ type: "delete", ids: selection })}
                      >
                        <Trash2 /> Delete
                      </Button>
                    ) : null}
                    <Button variant="ghost" size="icon-sm" aria-label="Clear selection" onClick={() => setSelection([])}>
                      <X />
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="mt-3" aria-busy={refreshing}>
                {refreshing ? (
                  <div className="space-y-2" role="status" aria-label="Loading folder">
                    {[0, 1, 2, 3, 4].map((row) => (
                      <Skeleton key={row} className="h-14 rounded-xl" />
                    ))}
                  </div>
                ) : items.length === 0 ? (
                  query.trim() !== "" ? (
                    <EmptyState
                      icon={FolderSearch}
                      title="No matches"
                      description={`Nothing in this folder matches “${query.trim()}”.`}
                      action={
                        <Button variant="outline" onClick={() => setQuery("")}>
                          Clear search
                        </Button>
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={FolderOpen}
                      title="This folder is empty"
                      description="Create a folder or add files you pick from this device."
                      action={
                        <Button onClick={() => setDialog({ type: "new-folder" })}>
                          <FolderPlus /> New folder
                        </Button>
                      }
                    />
                  )
                ) : view === "list" ? (
                  <ul aria-label="Folder contents" className="space-y-1">
                    {items.map(itemRow)}
                  </ul>
                ) : (
                  <ul
                    aria-label="Folder contents"
                    className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5"
                  >
                    {items.map(itemRow)}
                  </ul>
                )}
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                {items.length} item{items.length === 1 ? "" : "s"} · {formatBytes(sizeOf(fs, current.id))} in this
                folder (sample sizes). Right-click, long-press or use the ⋯ button for item actions.
              </p>
            </>
          )}
        </section>
      </div>

      <NameDialog
        open={dialog?.type === "new-folder"}
        title="New folder"
        description={`Creates a folder in ${pathOf(fs, current.id)} (demo filesystem).`}
        initial="New folder"
        submitLabel="Create folder"
        onClose={() => setDialog(null)}
        onSubmit={(name) =>
          apply(
            (state) => createFolder(state, current.id, name, newId("dir"), Date.now()),
            `Created “${name.trim()}”`,
          )
        }
      />
      <NameDialog
        open={dialog?.type === "rename"}
        title="Rename"
        description={`Rename “${renameTarget?.name ?? ""}” in the demo filesystem.`}
        initial={renameTarget?.name ?? ""}
        submitLabel="Rename"
        onClose={() => setDialog(null)}
        onSubmit={(name) =>
          renameTarget
            ? apply((state) => renameNode(state, renameTarget.id, name, Date.now()), `Renamed to “${name.trim()}”`)
            : "That item no longer exists."
        }
      />

      <FolderPickerDialog
        open={dialog?.type === "pick"}
        onOpenChange={(open) => !open && setDialog((prev) => (prev?.type === "pick" ? null : prev))}
        fs={fs}
        initialId={current.id}
        title={dialog?.type === "pick" && dialog.mode === "move" ? "Move to…" : "Copy to…"}
        description={
          dialog?.type === "pick"
            ? `Choose a destination for ${describe(fs, dialog.ids)} in the demo filesystem.`
            : ""
        }
        confirmLabel={dialog?.type === "pick" && dialog.mode === "move" ? "Move here" : "Copy here"}
        {...(dialog?.type === "pick" && dialog.mode === "move" ? { blockedIds: dialog.ids } : {})}
        onPick={(destinationId) => {
          if (dialog?.type !== "pick") return;
          const { ids, mode } = dialog;
          if (mode === "copy") {
            applyOrToast(
              (state) => copyNodes(state, ids, destinationId, () => newId("cp"), Date.now()),
              `Copied ${describe(fs, ids)} to ${fs.nodes[destinationId]?.name ?? "folder"}`,
            );
          } else if (settings.confirmMove) {
            // Runs after the picker closes itself.
            window.setTimeout(() => setDialog({ type: "confirm-move", ids, destinationId }), 0);
          } else {
            doMove(ids, destinationId);
          }
        }}
      />

      <AlertDialog
        open={dialog?.type === "confirm-move"}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">Move these items?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {dialog?.type === "confirm-move"
                ? `${describe(fs, dialog.ids)} will move to ${pathOf(fs, dialog.destinationId)} in the demo filesystem.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className={buttonVariants({ variant: "outline" })}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (dialog?.type === "confirm-move") doMove(dialog.ids, dialog.destinationId);
              }}
            >
              Move
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={dialog?.type === "delete"} onOpenChange={(open) => !open && setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">Delete {describe(fs, deleteIds)}?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {deleteCount > deleteIds.length
                ? `This removes ${deleteCount} items in total, including everything inside the selected folders. `
                : ""}
              This can’t be undone. It only affects the demo filesystem; nothing on your device is
              deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className={buttonVariants({ variant: "outline" })}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => {
                const label = describe(fs, deleteIds);
                applyOrToast((state) => deleteNodes(state, deleteIds), `Deleted ${label}`);
                setSelection([]);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}