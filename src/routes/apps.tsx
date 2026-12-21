import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AppsPage, type AppFilters } from "@/components/nexus/apps-page";

export const Route = createFileRoute("/apps")({
  validateSearch: z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    app: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Installed Apps — Nexus Utility" },
      {
        name: "description",
        content:
          "Sample Quest app inventory with search, categories and app details. Browsers cannot list or launch installed apps.",
      },
      { property: "og:title", content: "Installed Apps — Nexus Utility" },
      {
        property: "og:description",
        content: "Sample app inventory with search, categories and per-app details.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppsRoute,
});

function AppsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filters: AppFilters = {
    q: search.q ?? "",
    category: search.category ?? "all",
    app: search.app ?? null,
  };
  return (
    <AppsPage
      filters={filters}
      onChange={(patch) => {
        const next = { ...filters, ...patch };
        void navigate({
          to: ".",
          replace: true,
          search: {
            ...(next.q !== "" ? { q: next.q } : {}),
            ...(next.category !== "all" ? { category: next.category } : {}),
            ...(next.app !== null ? { app: next.app } : {}),
          },
        });
      }}
    />
  );
}