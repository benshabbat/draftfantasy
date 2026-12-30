"use client";

import { useLive } from "@/stores/league-provider";
import { FixtureList } from "./Fixtures";
import { LiveFeed } from "./Timeline";

export function MatchesView() {
  const gw = useLive((d) => d.gw);
  const live = useLive((d) => d.live);
  return (
    <div className="split pitchside" data-live={live || undefined}>
      <div><h1>משחקי מחזור {gw}</h1><FixtureList /></div>
      <aside className="panel">
        <h2>{live ? "עכשיו במגרשים" : "מה קרה במגרשים"}</h2>
        <LiveFeed />
      </aside>
    </div>
  );
}
