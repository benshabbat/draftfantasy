"use client";

import { useLive } from "@/stores/league-provider";
import { FixtureList } from "./Fixtures";

export function MatchesView() {
  const gw = useLive((d) => d.gw);
  return <div className="page"><h1>משחקי מחזור {gw}</h1><FixtureList /></div>;
}
