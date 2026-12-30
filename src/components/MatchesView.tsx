"use client";

import { useState } from "react";
import { useLive } from "@/stores/league-provider";
import { FixtureList, FixtureStrip } from "./Fixtures";
import { NextRound, RoundPicker } from "./NextRound";
import { LiveFeed } from "./Timeline";
import { Segmented } from "./ui";

export function MatchesView() {
  const current = useLive((d) => d.gw);
  const last = useLive((d) => d.lastGw);
  const [picked, setPicked] = useState<number | null>(null);
  // כשהמחזור שנבחר מתחיל הוא הופך לנוכחי
  const gw = picked !== null && picked > current && picked <= last ? picked : current;
  const live = useLive((d) => d.live);
  const feed = live ? "עכשיו במגרשים" : "מה קרה במגרשים";
  // במסך צר מוצג אחד מהשניים, כדי שהמשחקים לא יידחקו מתחת לפיד ארוך
  const [view, setView] = useState<"games" | "feed">("games");
  const head = <><h1 className="matches-title">משחקי מחזור {gw}</h1><RoundPicker value={gw} onChange={setPicked} /></>;
  if (gw !== current) return <>{head}<NextRound key={gw} gw={gw} /></>;
  return (
    <>
      {head}
      <div className="narrow-only"><Segmented label="תצוגה" options={[{ id: "games", label: "משחקים והרכבים" }, { id: "feed", label: feed }]} value={view} onChange={setView} /></div>
      <div className="split pitchside" data-view={view}>
        <div><FixtureStrip /><FixtureList /></div>
        <aside className="panel">
          <h2>{feed}</h2>
          <LiveFeed />
        </aside>
      </div>
    </>
  );
}
