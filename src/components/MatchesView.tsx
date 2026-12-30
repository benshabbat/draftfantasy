"use client";

import { useState } from "react";
import { useLive } from "@/stores/league-provider";
import { FixtureList, FixtureStrip } from "./Fixtures";
import { LiveFeed } from "./Timeline";
import { Segmented } from "./ui";

export function MatchesView() {
  const gw = useLive((d) => d.gw);
  const live = useLive((d) => d.live);
  const feed = live ? "עכשיו במגרשים" : "מה קרה במגרשים";
  // במסך צר מוצג אחד מהשניים, כדי שהמשחקים לא יידחקו מתחת לפיד ארוך
  const [view, setView] = useState<"games" | "feed">("games");
  return (
    <>
      <h1 className="matches-title">משחקי מחזור {gw}</h1>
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
