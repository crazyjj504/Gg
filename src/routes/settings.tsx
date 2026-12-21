import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleSlash, PlugZap, RotateCcw, TriangleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { OnboardingDialog } from "@/components/nexus/onboarding";
import { Notice, PageHeader, Panel, Pill } from "@/components/nexus/ui";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { CAPABILITIES, type CapabilityLevel } from "@/lib/nexus/capabilities";
import { APP_VERSION, settingsStore, updateSettings, type Settings } from "@/lib/nexus/settings";
import { resetAllStores, useStore } from "@/lib/nexus/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Nexus Utility" },
      {
        name: "description",
        content:
          "Appearance, VR comfort, file defaults, confirmations, mod.io integration status and the capability matrix.",
      },
      { property: "og:title", content: "Settings — Nexus Utility" },
      {
        property: "og:description",
        content: "Appearance, VR comfort, integrations and what this prototype can and can't do.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b py-3 last:border-b-0">
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-lg font-medium">{label}</p>
        {hint ? <p className="text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

function Toggle({ label, hint, field }: { label: string; hint?: string; field: keyof Settings }) {
  const settings = useStore(settingsStore);
  return (
    <Row label={label} {...(hint ? { hint } : {})}>
      <Switch
        aria-label={label}
        checked={settings[field] === true}
        onCheckedChange={(checked) => updateSettings({ [field]: checked })}
        className="h-8 w-14 [&>span]:size-7 [&>span]:data-[state=checked]:translate-x-6"
      />
    </Row>
  );
}

function Choice<T extends string>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <Row label={label} {...(hint ? { hint } : {})}>
      <div className="w-64">
        <Select value={value} onValueChange={(next) => onChange(next as T)}>
          <SelectTrigger aria-label={label}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(options) as T[]).map((key) => (
              <SelectItem key={key} value={key}>
                {options[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </Row>
  );
}

const LEVEL: Record<CapabilityLevel, { label: string; tone: "success" | "warning" | "danger"; icon: typeof Check }> = {
  available: { label: "Works", tone: "success", icon: Check },
  limited: { label: "Limited", tone: "warning", icon: TriangleAlert },
  unavailable: { label: "Not possible", tone: "danger", icon: CircleSlash },
};

function SettingsPage() {
  const settings = useStore(settingsStore);
  const [resetting, setResetting] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Comfort, defaults, integrations and what this prototype can do." />

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Appearance">
          <Choice label="Background" value={settings.theme} options={{ graphite: "Graphite", black: "Deep black" }} onChange={(theme) => updateSettings({ theme })} />
          <Choice label="Accent" value={settings.accent} options={{ cyan: "Cyan", teal: "Teal" }} onChange={(accent) => updateSettings({ accent })} />
          <Toggle label="High contrast" hint="Brighter text and stronger outlines." field="highContrast" />
        </Panel>

        <Panel title="VR comfort">
          <Row label="UI scale" hint={`${Math.round(settings.uiScale * 100)}% · larger is easier to read and point at.`}>
            <Slider
              aria-label="UI scale"
              className="w-64"
              min={0.85}
              max={1.4}
              step={0.05}
              value={[settings.uiScale]}
              onValueChange={([value]) => value !== undefined && updateSettings({ uiScale: value })}
            />
          </Row>
          <Toggle label="Reduced motion" hint="Turns off animations and transitions." field="reducedMotion" />
        </Panel>

        <Panel title="File view defaults">
          <Choice label="Default view" value={settings.fileView} options={{ list: "List", grid: "Grid" }} onChange={(fileView) => updateSettings({ fileView })} />
          <Choice
            label="Default sort"
            value={settings.fileSort}
            options={{ name: "Name", modified: "Date modified", size: "Size", type: "Type" }}
            onChange={(fileSort) => updateSettings({ fileSort })}
          />
          <Toggle label="Sort descending" field="fileSortDescending" />
          <Toggle label="Show folder tree" hint="On wide screens." field="showFolderTree" />
        </Panel>

        <Panel title="Confirmations">
          <Row label="Confirm before deleting" hint="Always on. Deleting can’t be undone.">
            <Pill tone="primary" icon={Check}>
              Always
            </Pill>
          </Row>
          <Toggle label="Confirm before moving files" field="confirmMove" />
          <Toggle label="Confirm before uninstalling mods" field="confirmModUninstall" />
          <Toggle label="Confirm before quarantine (demo)" field="confirmQuarantine" />
        </Panel>
      </div>

      <div id="modio" className="scroll-mt-24">
        <Panel
          title="mod.io integration"
          action={
            <Pill tone="danger" icon={CircleSlash}>
              Not connected
            </Pill>
          }
        >
          <Notice tone="warning" icon={PlugZap} title="Live mod.io needs credentials and a backend">
            Live browsing and installs require a valid mod.io API key, user sign-in (OAuth) and a
            backend that keeps those credentials on the server. None of that is set up in this
            prototype, so there is nowhere to enter a key here on purpose: secrets must never be
            stored in the browser. Real installs also need the native companion.
          </Notice>
          <div className="mt-2">
            <Choice
              label="Mod data source"
              hint="Switch to “live” to preview the not-connected state on the Mods screen."
              value={settings.modProvider}
              options={{ demo: "Demo catalog (sample data)", "modio-live": "mod.io live (not connected)" }}
              onChange={(modProvider) => updateSettings({ modProvider })}
            />
            <Row label="API key" hint="Stored server-side only once a backend is connected.">
              <Pill>Not configured</Pill>
            </Row>
            <Row label="User sign-in (OAuth)">
              <Pill>Not configured</Pill>
            </Row>
            <Row label="Test connection">
              <Button
                variant="outline"
                onClick={() =>
                  toast.error("mod.io is not connected", {
                    description: "No backend or credentials are configured in this prototype.",
                  })
                }
              >
                Test
              </Button>
            </Row>
          </div>
        </Panel>
      </div>

      <Panel title="Permissions & capabilities" description="What works in the browser today, and what a signed native Android companion would add. No root access, ever.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left">
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b">
                <th className="py-3 pr-4 font-semibold">Capability</th>
                <th className="py-3 pr-4 font-semibold">In this web app</th>
                <th className="py-3 font-semibold">With native companion (not built)</th>
              </tr>
            </thead>
            <tbody>
              {CAPABILITIES.map((capability) => {
                const level = LEVEL[capability.web];
                return (
                  <tr key={capability.id} className="border-b align-top last:border-b-0">
                    <td className="py-3 pr-4">
                      <p className="font-medium">{capability.name}</p>
                      <p className="text-sm text-muted-foreground">{capability.area}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <Pill tone={level.tone} icon={level.icon}>
                        {level.label}
                      </Pill>
                      <p className="mt-1 text-sm text-muted-foreground">{capability.webNote}</p>
                    </td>
                    <td className="py-3 text-muted-foreground">{capability.nativeNote}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="About">
        <Row label="Nexus Utility" hint="Web app prototype for Quest Browser. Not a native Quest app.">
          <span className="font-mono">{APP_VERSION}</span>
        </Row>
        <Row label="Help & browser limitations">
          <Button variant="outline" onClick={() => setHelpOpen(true)}>
            Show welcome guide
          </Button>
        </Row>
        <Row label="Reset demo data" hint="Restores sample files, mods, favorites, history and settings.">
          <Button variant="outline" onClick={() => setResetting(true)}>
            <RotateCcw /> Reset
          </Button>
        </Row>
      </Panel>

      <OnboardingDialog open={helpOpen} onOpenChange={setHelpOpen} />
      <AlertDialog open={resetting} onOpenChange={setResetting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">Reset all demo data?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              Your changes to the demo files, favorites, simulated mod installs, history and
              settings in this browser will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className={buttonVariants({ variant: "outline" })}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => {
                resetAllStores();
                updateSettings({ onboardingSeen: true });
                toast.success("Demo data reset");
              }}
            >
              Reset everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}