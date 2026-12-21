import { createFileRoute } from "@tanstack/react-router";

import { SecurityPage } from "@/components/nexus/security-page";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security — Nexus Utility" },
      {
        name: "description",
        content:
          "Preview of the file scanning flow. No antivirus engine is connected; the demo checks file names only.",
      },
      { property: "og:title", content: "Security — Nexus Utility" },
      {
        property: "og:description",
        content: "Scan flow preview with history and suspicious-file education. Scanner not connected.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SecurityPage,
});