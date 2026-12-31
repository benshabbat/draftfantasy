"use client";

import Link from "next/link";
import { useLeague, useLive, useMyDuel } from "@/stores/league-provider";
import { BenchOrder } from "./BenchOrder";
import { DuelPitch } from "./DuelPitch";
import { FixtureStrip } from "./Fixtures";
import { LatestNews } from "./News";
import { NextStep } from "./NextStep";
import { Changes, DuelList, NextUp, Stakes, TopScorers, Watching } from "./Panels";
import { Tabs } from "./Tabs";
import { LiveFeed } from "./Timeline";
import { UpdateList } from "./Updates";

export function HomeView() {
  const mine = useMyDuel();
  const told = useLeague((s) => Object.values(s.timelines).some((l) => l.length > 0));
  const duels = useLive((d) => d.duels);
  return (
    <div className="stage">
      <div className="stage-main">
        <NextStep />
        <FixtureStrip />
        {mine ? <DuelPitch duel={mine} /> : <p className="empty">אין לך עימות במחזור הזה.</p>}
      </div>
      <aside className="stage-side">
        <Tabs
          label="מידע על המחזור"
          tabs={[
            { id: "now", label: "עכשיו", content: <>{told ? <><h2>מה קורה במגרשים</h2><LiveFeed start="league" step={6} /></> : <><h2>שערים ובישולים</h2><Changes /></>}{mine && <><h2>מה עוד יכול להשתנות</h2><Stakes duel={mine} /></>}</> },
            { id: "bench", label: "ספסל", content: mine ? <><h2>מי עולה מהספסל</h2><BenchOrder duel={mine} /></> : null },
            { id: "league", label: "הליגה", content: <><h2>שאר העימותים</h2><DuelList duels={duels.filter((d) => d !== mine)} /><h2>מובילי הנקודות</h2><TopScorers /></> },
            { id: "watch", label: "מעקב", content: <><h2>השחקנים במעקב</h2><Watching /><h2>מה הלאה</h2><NextUp /></> },
            { id: "updates", label: "עדכונים", content: <><h2>מה חדש בסגלים</h2><UpdateList limit={5} empty="אין כרגע עדכונים." /><h2>כותרות מעברים</h2><LatestNews limit={4} /><Link className="more" href="/transfers">לכל המעברים והעדכונים</Link></> },
          ]}
        />
      </aside>
    </div>
  );
}
