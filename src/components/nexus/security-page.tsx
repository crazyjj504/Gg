import {
  Archive,
  ArchiveRestore,
  CircleSlash,
  FileWarning,
  History,
  Play,
  ShieldOff,
  ShieldQuestion,
  Square,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/lib/nexus/format";
import { ROOT_ID, childrenOf, descendantsOf, fsStore, isRestricted, pathOf } from "@/lib/nexus/fs";
import {
  NAME_RULES,
  activeScanner,
  matchNameRule,
  scanHistoryStore,
  type DemoFlag,
  type DemoScanRun,
} from "@/lib/nexus/scanner";
import { settingsStore } from "@/lib/nexus/settings";
import { newId, useStore } from "@/lib/nexus/store";

import { EmptyState, Notice, PageHeader, Panel, Pill, SampleBadge } from "./ui";

const EDUCATION = [
  {
    title: "Double extensions",
    body: "A name like “invoice.pdf.exe” is a program pretending to be a document. The last extension is the one that counts.",
  },
  {
    title: "APKs from unknown sources",
    body: "Sideloaded apps skip store review. Only install packages from developers you can verify, and check the permissions they ask for.",
  },
  {
    title: "Mods that ask for too much",
    body: "A map or skin shouldn’t need an installer, a login, or to run code outside the game. Prefer mods from the game’s official mod.io page.",
  },
  {
    title: "Archives with surprises",
    body: "Zip files can hide executables several folders deep. Look through the contents before copying them into a game folder.",
  },
  {
    title: "A name check is not a scan",
    body: "The walkthrough on this page only looks at file names. Malware can have a perfectly ordinary name, so nothing here can tell you a file is safe.",
  },
];

interface Running {
  targetPath: string;
  total: number;
  done: number;
  currentName: string;
}

function ruleLabel(ruleId: string) {
  return NAME_RULES.find((rule) => rule.id === ruleId);
}

export function SecurityPage() {
  const fs = useStore(fsStore);
  const history = useStore(scanHistoryStore);
  const settings = useStore(settingsStore);
  const [target, setTarget] = useState(ROOT_ID);
  const [running, setRunning] = useState<Running | null>(null);
  const [pendingQuarantine, setPendingQuarantine] = useState<{ runId: string; flag: DemoFlag } | null>(null);
  const [clearing, setClearing] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearInterval(timer.current);
    },
    [],
  );

  const targets = [ROOT_ID, ...childrenOf(fs, ROOT_ID).filter((n) => n.kind === "folder" && n.restricted !== true).map((n) => n.id)];
  const latest = history[0];

  const finish = (run: DemoScanRun) => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setRunning(null);
    scanHistoryStore.set((prev) => [run, ...prev].slice(0, 20));
  };

  const startWalkthrough = () => {
    const state = fsStore.get();
    const entries = descendantsOf(state, target).filter(
      (node) => node.kind === "file" && !isRestricted(state, node.id),
    );
    const targetPath = pathOf(state, target);
    const run: DemoScanRun = {
      id: newId("scan"),
      startedAt: Date.now(),
      targetPath,
      entriesWalked: 0,
      cancelled: false,
      flags: [],
    };
    if (entries.length === 0) {
      finish(run);
      return;
    }
    let index = 0;
    setRunning({ targetPath, total: entries.length, done: 0, currentName: entries[0]?.name ?? "" });
    timer.current = window.setInterval(() => {
      const node = entries[index];
      if (!node) return;
      const rule = matchNameRule(node.name);
      if (rule) {
        run.flags.push({
          fileId: node.id,
          name: node.name,
          path: pathOf(state, node.id),
          ruleId: rule.id,
          quarantined: false,
        });
      }
      index += 1;
      run.entriesWalked = index;
      if (index >= entries.length) finish(run);
      else setRunning({ targetPath, total: entries.length, done: index, currentName: entries[index]?.name ?? "" });
    }, 110);
    cancelRef.current = () => finish({ ...run, cancelled: true });
  };
  const cancelRef = useRef<() => void>(() => undefined);

  const setQuarantined = (runId: string, fileId: string, quarantined: boolean) => {
    scanHistoryStore.set((prev) =>
      prev.map((run) =>
        run.id !== runId
          ? run
          : {
              ...run,
              flags: run.flags.map((flag) => (flag.fileId === fileId ? { ...flag, quarantined } : flag)),
            },
      ),
    );
    toast.info(quarantined ? "Marked as quarantined (demo)" : "Quarantine mark removed (demo)", {
      description: "This is only a label in the demo. No file was moved, blocked or changed.",
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security"
        description="A preview of how file scanning will work once a real scanner is connected."
        badge={
          <Pill tone="danger" icon={ShieldOff}>
            Scanner not connected
          </Pill>
        }
      />

      <Notice tone="danger" icon={ShieldOff} title="No antivirus engine is connected">
        Nexus Utility does not scan files and cannot tell you whether anything is safe or infected.
        The walkthrough below only checks file <em>names</em> in the demo filesystem against a few
        simple patterns so you can see the flow. Don’t rely on it for protection.
      </Notice>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel
          title="Demo scan walkthrough"
          description="Walks the simulated folders and flags names that match a pattern."
          action={<SampleBadge>Name check only</SampleBadge>}
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <p className="mb-1.5 text-sm font-medium text-muted-foreground" id="scan-target-label">
                Folder to walk
              </p>
              <Select value={target} onValueChange={setTarget} disabled={running !== null}>
                <SelectTrigger aria-labelledby="scan-target-label">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {targets.map((id) => (
                    <SelectItem key={id} value={id}>
                      {id === ROOT_ID ? "Internal storage (all demo folders)" : fs.nodes[id]?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {running ? (
              <Button variant="outline" size="lg" onClick={() => cancelRef.current()}>
                <Square /> Stop
              </Button>
            ) : (
              <Button size="lg" onClick={startWalkthrough}>
                <Play /> Run demo walkthrough
              </Button>
            )}
          </div>

          {running ? (
            <div className="mt-5 rounded-xl border bg-secondary/30 p-4" role="status" aria-live="polite">
              <p className="mb-2 font-semibold">
                Checking names… {running.done} of {running.total}
              </p>
              <Progress
                value={(running.done / running.total) * 100}
                aria-label="Demo walkthrough progress"
              />
              <p className="mt-2 truncate font-mono text-sm text-muted-foreground">{running.currentName}</p>
            </div>
          ) : null}

          <div className="mt-6">
            <h3 className="mb-3 text-lg font-semibold">Latest result</h3>
            {!latest ? (
              <EmptyState
                icon={ShieldQuestion}
                title="No walkthrough run yet"
                description="Run the demo walkthrough to see what results would look like. Remember: it checks names only."
              />
            ) : (
              <RunResult
                run={latest}
                onQuarantine={(flag) => {
                  if (flag.quarantined) setQuarantined(latest.id, flag.fileId, false);
                  else if (settings.confirmQuarantine) setPendingQuarantine({ runId: latest.id, flag });
                  else setQuarantined(latest.id, flag.fileId, true);
                }}
              />
            )}
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel title="Scanner engine">
            <dl className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Engine</dt>
                <dd className="font-semibold">{activeScanner.label}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <Pill tone="danger" icon={CircleSlash}>
                    Not connected
                  </Pill>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Real-time protection</dt>
                <dd className="font-semibold">Unavailable</dd>
              </div>
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">
              The app has a scanner slot ready. A real engine needs the native companion so it can
              read actual files; a web page can’t.
            </p>
          </Panel>

          <Panel title="What to watch for" description="Habits that help, with or without a scanner.">
            <Accordion type="single" collapsible>
              {EDUCATION.map((item) => (
                <AccordionItem key={item.title} value={item.title}>
                  <AccordionTrigger className="min-h-12 text-left text-base font-semibold">
                    {item.title}
                  </AccordionTrigger>
                  <AccordionContent className="text-base text-muted-foreground">
                    {item.body}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Panel>
        </div>
      </div>

      <Panel
        title="History"
        description="Past demo walkthroughs, saved in this browser."
        action={
          history.length > 0 ? (
            <Button variant="outline" size="sm" onClick={() => setClearing(true)}>
              <Trash2 /> Clear history
            </Button>
          ) : undefined
        }
      >
        {history.length === 0 ? (
          <EmptyState icon={History} title="No history yet" description="Runs will be listed here." />
        ) : (
          <ul className="divide-y">
            {history.map((run) => (
              <li key={run.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="font-medium">{formatDateTime(run.startedAt)}</span>
                <span className="min-w-0 flex-1 truncate font-mono text-sm text-muted-foreground">
                  {run.targetPath}
                </span>
                <span className="text-muted-foreground">{run.entriesWalked} names checked</span>
                {run.cancelled ? <Pill>Stopped early</Pill> : null}
                <Pill tone={run.flags.length > 0 ? "warning" : "neutral"}>
                  {run.flags.length} flagged by name
                </Pill>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <AlertDialog open={pendingQuarantine !== null} onOpenChange={(open) => !open && setPendingQuarantine(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">Mark as quarantined (demo)?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              “{pendingQuarantine?.flag.name}” will get a quarantine label in this result. This is a
              concept preview: the file is not moved, blocked or changed, and it has not been scanned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className={buttonVariants({ variant: "outline" })}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingQuarantine) {
                  setQuarantined(pendingQuarantine.runId, pendingQuarantine.flag.fileId, true);
                }
              }}
            >
              Mark as quarantined
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={clearing} onOpenChange={setClearing}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">Clear walkthrough history?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              This removes all saved demo results and quarantine labels from this browser.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className={buttonVariants({ variant: "outline" })}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => scanHistoryStore.set([])}
            >
              Clear history
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RunResult({ run, onQuarantine }: { run: DemoScanRun; onQuarantine: (flag: DemoFlag) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-muted-foreground">
        {formatDateTime(run.startedAt)} · checked {run.entriesWalked} file names in{" "}
        <span className="font-mono text-sm">{run.targetPath}</span>
        {run.cancelled ? " · stopped early" : ""}
      </p>
      {run.flags.length === 0 ? (
        <Notice tone="neutral" icon={ShieldQuestion} title="No names matched a pattern">
          That is not a clean bill of health. File contents were not examined, so this says nothing
          about whether these files are safe.
        </Notice>
      ) : (
        <>
          <ul className="space-y-2" aria-label="Flagged names">
            {run.flags.map((flag) => {
              const rule = ruleLabel(flag.ruleId);
              return (
                <li key={flag.fileId} className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/35 bg-warning/8 p-4">
                  <FileWarning className="size-7 shrink-0 text-warning" aria-hidden />
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                      <span className="break-all">{flag.name}</span>
                      <Pill tone="warning">{rule?.label ?? "Name pattern"}</Pill>
                      {flag.quarantined ? (
                        <Pill tone="primary" icon={Archive}>
                          Quarantined (demo)
                        </Pill>
                      ) : null}
                    </p>
                    <p className="truncate font-mono text-sm text-muted-foreground">{flag.path}</p>
                    <p className="mt-1 text-muted-foreground">{rule?.explanation}</p>
                  </div>
                  <Button variant="outline" onClick={() => onQuarantine(flag)}>
                    {flag.quarantined ? (
                      <>
                        <ArchiveRestore /> Remove mark
                      </>
                    ) : (
                      <>
                        <Archive /> Quarantine (demo)
                      </>
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-muted-foreground">
            Flagged by name only. A flag doesn’t mean a file is harmful, and files without a flag
            have not been verified as safe.
          </p>
        </>
      )}
    </div>
  );
}