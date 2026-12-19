import { ClientOnly, createFileRoute } from "@tanstack/react-router";

import CascadeApp from "@/components/cascade/CascadeApp";
import { AppSkeleton } from "@/components/cascade/Skeleton";

const description =
  "Adam is a multilingual chat workspace with saved conversations, personalized themes, and private accounts.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Adam — Your chat workspace" },
      { name: "description", content: description },
      { property: "og:title", content: "Adam — Your chat workspace" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <ClientOnly fallback={<AppSkeleton />}>
      <CascadeApp />
    </ClientOnly>
  );
}
