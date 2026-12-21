import { Check, Globe, Lock, Smartphone, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const WORKS = [
  "Explore, create, rename, copy, move and delete in a simulated Quest folder layout",
  "Browse a sample mod catalog and try the install, update and favorite flows",
  "Add files you pick yourself, and keep favorites and settings in this browser",
];
const BLOCKED = [
  "Browse real device folders such as /storage/emulated/0 or any app's private data",
  "See, launch, install or uninstall the apps on your headset",
  "Download mods into games, or scan files for malware",
];
const NATIVE = [
  "Scoped file access to folders you approve, through Android's own permission prompts",
  "A real app list from Android's package manager",
  "Mod downloads from mod.io via a secure server, and a real scanner engine",
];

function List({ items, icon: Icon, tone }: { items: string[]; icon: typeof Check; tone: string }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <Icon className={`mt-1 size-5 shrink-0 ${tone}`} aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function OnboardingDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-3xl">Welcome to Nexus Utility</DialogTitle>
          <DialogDescription className="text-lg">
            This is a web app prototype running in demo mode. It is not a native Quest app, and it
            has no root or system access. Everything marked “sample” is made-up data.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-success/35 bg-success/8 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Globe className="size-5 text-success" aria-hidden /> What works here
            </h3>
            <List items={WORKS} icon={Check} tone="text-success" />
          </section>
          <section className="rounded-2xl border border-warning/40 bg-warning/8 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Lock className="size-5 text-warning" aria-hidden /> What a browser can’t do
            </h3>
            <List items={BLOCKED} icon={X} tone="text-warning" />
          </section>
          <section className="rounded-2xl border border-primary/35 bg-primary/8 p-4 md:col-span-2">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Smartphone className="size-5 text-primary" aria-hidden /> The path to the real thing
            </h3>
            <p className="mb-3 text-muted-foreground">
              A signed native Android companion app would plug into the same screens and provide:
            </p>
            <List items={NATIVE} icon={Check} tone="text-primary" />
            <p className="mt-3 text-muted-foreground">
              Even then, Android keeps other apps’ private folders protected. Nexus Utility will
              never ask for root.
            </p>
          </section>
        </div>
        <DialogFooter>
          <Button size="lg" onClick={() => onOpenChange(false)}>
            Got it, explore the demo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}