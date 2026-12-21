import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { ModsPage, parseModShow, parseModSort, type ModFilters } from "@/components/nexus/mods-page";

export const Route = createFileRoute("/mods")({
  validateSearch: z.object({
    q: z.string().optional(),
    game: z.string().optional(),
    sort: z.string().optional(),
    show: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "mod.io Mods — Nexus Utility" },
      {
        name: "description",
        content:
          "Mod discovery browser with search, game filter, sorting, favorites and simulated installs over a demo catalog.",
      },
      { property: "og:title", content: "mod.io Mods — Nexus Utility" },
      {
        property: "og:description",
        content: "Browse a demo mod catalog with search, filters, favorites and simulated installs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ModsRoute,
});

function ModsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filters: ModFilters = {
    q: search.q ?? "",
    game: search.game ?? "all",
    sort: parseModSort(search.sort),
    show: parseModShow(search.show),
  };
  return (
    <ModsPage
      filters={filters}
      onChange={(patch) => {
        const next = { ...filters, ...patch };
        void navigate({
          to: ".",
          replace: true,
          search: {
            ...(next.q !== "" ? { q: next.q } : {}),
            ...(next.game !== "all" ? { game: next.game } : {}),
            ...(next.sort !== "popular" ? { sort: next.sort } : {}),
            ...(next.show !== "all" ? { show: next.show } : {}),
          },
        });
      }}
    />
  );
}