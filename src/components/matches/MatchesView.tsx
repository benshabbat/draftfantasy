"use client";

import { useState } from "react";
import { useLive } from "@/stores/league-provider";
import { Panel, ViewTabs } from "@/components/shared/ui";
import { FixtureList, FixtureStrip } from "./Fixtures";
import { NextRound, RoundPicker } from "./NextRound";
import { RoundRecap } from "./Recap";
import { LiveFeed } from "./Timeline";

type View = "games" | "best" | "feed";

export function MatchesView() {
  const current = useLive((d) => d.gw);
  const last = useLive((d) => d.lastGw);
  const [picked, setPicked] = useState<number | null>(null);
  const gw = picked !== null && picked >= 1 && picked <= last ? picked : current;
  const live = useLive((d) => d.live);
  const [view, setView] = useState<View>("games");
  const title = gw < current || (gw === current && view === "best") ? `המצטיינים של מחזור ${gw}` : `משחקי מחזור ${gw}`;
  const head = <><h1 className="matches-title">{title}</h1><RoundPicker value={gw} onChange={(n) => setPicked(n === current ? null : n)} /></>;
  if (gw > current) return <>{head}<NextRound key={gw} gw={gw} /></>;
  if (gw < current) return <>{head}<RoundRecap key={gw} gw={gw} /></>;
  return (
    <>
      {head}
      {/* במסך צר מוצג דבר אחד בכל פעם, כדי שהמשחקים לא יידחקו מתחת לפיד ארוך */}
      <ViewTabs options={[{ id: "games", label: "משחקים" }, { id: "best", label: "מצטיינים" }]} narrow={{ id: "feed", label: "מה קרה" }} value={view} onChange={setView} />
      {view === "best" ? <RoundRecap key={gw} gw={gw} /> : (
        <div className="split pitchside" data-view={view}>
          <div><FixtureStrip /><FixtureList /></div>
          <Panel as="aside" title={live ? "עכשיו במגרשים" : "מה קרה במגרשים"}><LiveFeed /></Panel>
        </div>
      )}
    </>
  );
}
