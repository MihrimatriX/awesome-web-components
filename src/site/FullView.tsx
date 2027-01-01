import { Suspense } from "react";
import type { ShowcaseItem } from "../showcase/types";

/** One component filling the window: `?view=<slug>`. Also what scripts/posters.mjs pictures. */
export function FullView({ item }: { item: ShowcaseItem }) {
  const { Component } = item;
  return (
    <main className="full-view" lang="en">
      <Suspense>
        <Component {...item.preview} height="100dvh" minHeight={0} />
      </Suspense>
    </main>
  );
}
