import { useNavigate } from "@tanstack/react-router";
import { AppWindow, Boxes } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DEMO_APPS } from "@/lib/nexus/apps";
import { fsStore, isRestricted, pathOf, ROOT_ID } from "@/lib/nexus/fs";
import { DEMO_GAMES, DEMO_MODS } from "@/lib/nexus/mods";
import { useStore } from "@/lib/nexus/store";

import { FileIcon } from "./ui";

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const fs = useStore(fsStore);
  const navigate = useNavigate();
  const files = Object.values(fs.nodes).filter(
    (node) => node.id !== ROOT_ID && (node.restricted === true || !isRestricted(fs, node.id)),
  );
  const go = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Search Nexus Utility</DialogTitle>
        <DialogDescription className="sr-only">
          Search the demo files, sample mods and sample apps.
        </DialogDescription>
        <Command className="bg-card [&_[cmdk-input-wrapper]]:h-16 [&_[cmdk-input-wrapper]]:pr-14 [&_[cmdk-input-wrapper]_svg]:size-5 [&_[cmdk-input]]:h-16 [&_[cmdk-input]]:text-lg [&_[cmdk-item]]:min-h-12 [&_[cmdk-item]]:gap-3 [&_[cmdk-item]]:rounded-lg [&_[cmdk-item]]:px-3 [&_[cmdk-item]]:text-base [&_[cmdk-group-heading]]:text-sm">
          <CommandInput placeholder="Search demo files, mods and apps…" />
          <CommandList className="max-h-[60dvh] p-2">
            <CommandEmpty className="py-10 text-center text-base text-muted-foreground">
              Nothing in the demo data matches that.
            </CommandEmpty>
            <CommandGroup heading="Demo files">
              {files.map((node) => (
                <CommandItem
                  key={node.id}
                  value={`${node.name} ${pathOf(fs, node.id)}`}
                  onSelect={() =>
                    go(() =>
                      void navigate({
                        to: "/files",
                        search: {
                          folder: node.kind === "folder" ? node.id : (node.parentId ?? ROOT_ID),
                        },
                      }),
                    )
                  }
                >
                  <FileIcon node={node} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{node.name}</span>
                    <span className="block truncate font-mono text-xs text-muted-foreground">
                      {pathOf(fs, node.id)}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Sample mods">
              {DEMO_MODS.map((mod) => (
                <CommandItem
                  key={mod.id}
                  value={`${mod.name} ${mod.author} mod`}
                  onSelect={() => go(() => void navigate({ to: "/mods", search: { q: mod.name } }))}
                >
                  <Boxes className="text-primary" />
                  <span className="min-w-0 flex-1 truncate font-medium">{mod.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {DEMO_GAMES.find((game) => game.id === mod.gameId)?.name}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Sample apps">
              {DEMO_APPS.map((app) => (
                <CommandItem
                  key={app.id}
                  value={`${app.name} ${app.packageName} app`}
                  onSelect={() => go(() => void navigate({ to: "/apps", search: { app: app.id } }))}
                >
                  <AppWindow className="text-primary" />
                  <span className="min-w-0 flex-1 truncate font-medium">{app.name}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">
                    {app.packageName}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}