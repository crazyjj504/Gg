import { ChevronRight, Folder, FolderLock, FolderOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ROOT_ID,
  ancestorsOf,
  childrenOf,
  isInside,
  pathOf,
  type FsNode,
  type FsState,
} from "@/lib/nexus/fs";
import { cn } from "@/lib/utils";

interface TreeProps {
  fs: FsState;
  selectedId: string;
  onSelect: (id: string) => void;
  /** Folders (and everything inside them) that cannot be chosen. */
  blockedIds?: string[];
  blockRestricted?: boolean;
}

export function FolderTree({ fs, selectedId, onSelect, blockedIds, blockRestricted }: TreeProps) {
  const [expanded, setExpanded] = useState<string[]>([ROOT_ID]);

  // Keep the path to the selected folder open.
  useEffect(() => {
    const chain = ancestorsOf(fs, selectedId).map((node) => node.id);
    setExpanded((prev) => {
      const missing = chain.filter((id) => !prev.includes(id));
      return missing.length === 0 ? prev : [...prev, ...missing];
    });
  }, [fs, selectedId]);

  const toggle = (id: string) =>
    setExpanded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const renderNode = (node: FsNode, depth: number) => {
    const folders = childrenOf(fs, node.id)
      .filter((child) => child.kind === "folder")
      .sort((a, b) => a.name.localeCompare(b.name));
    const open = expanded.includes(node.id);
    const selected = node.id === selectedId;
    const blocked =
      (blockRestricted === true && node.restricted === true) ||
      (blockedIds ?? []).some((id) => isInside(fs, node.id, id));
    const Icon = node.restricted === true ? FolderLock : open ? FolderOpen : Folder;
    return (
      <li key={node.id} role="treeitem" aria-expanded={folders.length > 0 ? open : undefined} aria-selected={selected}>
        <div className="flex items-center" style={{ paddingLeft: `${depth * 1.1}rem` }}>
          {folders.length > 0 && node.restricted !== true ? (
            <button
              type="button"
              onClick={() => toggle(node.id)}
              aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <ChevronRight className={cn("size-5 transition-transform", open && "rotate-90")} />
            </button>
          ) : (
            <span className="size-10 shrink-0" />
          )}
          <button
            type="button"
            disabled={blocked}
            onClick={() => onSelect(node.id)}
            className={cn(
              "flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left hover:bg-accent disabled:cursor-not-allowed disabled:opacity-45",
              selected && "bg-primary/15 font-semibold text-primary hover:bg-primary/20",
            )}
          >
            <Icon
              className={cn("size-5 shrink-0", node.restricted === true && "text-warning")}
              aria-hidden
            />
            <span className="truncate">{node.id === ROOT_ID ? "Internal storage" : node.name}</span>
          </button>
        </div>
        {open && folders.length > 0 && node.restricted !== true ? (
          <ul role="group">{folders.map((child) => renderNode(child, depth + 1))}</ul>
        ) : null}
      </li>
    );
  };

  const root = fs.nodes[ROOT_ID];
  if (!root) return null;
  return (
    <ul role="tree" aria-label="Folders" className="space-y-0.5">
      {renderNode(root, 0)}
    </ul>
  );
}

export function FolderPickerDialog({
  open,
  onOpenChange,
  fs,
  title,
  description,
  confirmLabel,
  initialId = ROOT_ID,
  blockedIds,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fs: FsState;
  title: string;
  description: string;
  confirmLabel: string;
  initialId?: string;
  blockedIds?: string[];
  onPick: (folderId: string) => void;
}) {
  const [picked, setPicked] = useState(initialId);
  useEffect(() => {
    if (open) setPicked(initialId);
  }, [open, initialId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogDescription className="text-base">{description}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[45dvh] overflow-y-auto rounded-xl border bg-background/50 p-2">
          <FolderTree
            fs={fs}
            selectedId={picked}
            onSelect={setPicked}
            blockRestricted
            {...(blockedIds ? { blockedIds } : {})}
          />
        </div>
        <p className="truncate font-mono text-sm text-muted-foreground">{pathOf(fs, picked)}</p>
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onPick(picked);
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}