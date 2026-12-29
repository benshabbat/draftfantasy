"use client";

import { useLive } from "@/stores/league-provider";
import { FixtureList } from "./Fixtures";

export function MatchesView() {
  const gw = useLive((d) => d.gw);
  return (
    <div className="page">
      <h1>משחקי מחזור {gw}</h1>
      <p className="legend"><i data-tone="mine" /> שלי <i data-tone="rival" /> של היריב שלי <i data-tone="league" /> של שאר הליגה</p>
      <FixtureList />
    </div>
  );
}
