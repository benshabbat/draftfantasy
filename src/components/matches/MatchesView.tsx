"use client";

import { useState } from "react";
import { useLive } from "@/stores/league-provider";
import { Segmented } from "@/components/shared/ui";
import { FixtureList, FixtureStrip } from "./Fixtures";
import { NextRound, RoundPicker } from "./NextRound";
import { RoundRecap } from "./Recap";
import { LiveFeed } from "./Timeline";

export function MatchesView() {
  const current = useLive((d) => d.gw);
  const last = useLive((d) => d.lastGw);
  const [picked, setPicked] = useState<number | null>(null);
  const gw = picked !== null && picked >= 1 && picked <= last ? picked : current;
  const live = useLive((d) => d.live);
  const feed = live ? "עכשיו במגרשים" : "מה קרה במגרשים";
  // במסך צר מוצג דבר אחד בכל פעם, כדי שהמשחקים לא יידחקו מתחת לפיד ארוך
  const [view, setView] = useState<"games" | "feed" | "best">("games");
  const title = gw < current || (gw === current && view === "best") ? `המצטיינים של מחזור ${gw}` : `משחקי מחזור ${gw}`;
  const head = <><h1 className="matches-title">{title}</h1><RoundPicker value={gw} onChange={(n) => setPicked(n === current ? null : n)} /></>;
  if (gw > current) return <>{head}<NextRound key={gw} gw={gw} /></>;
  if (gw < current) return <>{head}<RoundRecap key={gw} gw={gw} /></>;
  const games = { id: "games", label: "משחקים" } as const, best = { id: "best", label: "מצטיינים" } as const;
  return (
    <>
      {head}
      <div className="narrow-only"><Segmented label="תצוגה" options={[games, best, { id: "feed", label: "מה קרה" }]} value={view} onChange={setView} /></div>
      <div className="wide-only"><Segmented label="תצוגה" options={[games, best]} value={view === "feed" ? "games" : view} onChange={setView} /></div>
      {view === "best" ? <RoundRecap key={gw} gw={gw} /> : (
        <div className="split pitchside" data-view={view}>
          <div><FixtureStrip /><FixtureList /></div>
          <aside className="panel">
            <h2>{feed}</h2>
            <LiveFeed />
          </aside>
        </div>
      )}
    </>
  );
}
