import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { FilesPage } from "@/components/nexus/files-page";
import { ROOT_ID } from "@/lib/nexus/fs";

export const Route = createFileRoute("/files")({
  validateSearch: z.object({ folder: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Files — Nexus Utility" },
      {
        name: "description",
        content:
          "File explorer over a simulated Quest storage layout: browse, create, rename, copy, move and delete in demo mode.",
      },
      { property: "og:title", content: "Files — Nexus Utility" },
      {
        property: "og:description",
        content: "A working file explorer over a simulated Quest storage layout.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FilesRoute,
});

function FilesRoute() {
  const { folder } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <FilesPage
      folderId={folder ?? ROOT_ID}
      onNavigate={(id) =>
        void navigate({ to: ".", search: id === ROOT_ID ? {} : { folder: id } })
      }
    />
  );
}