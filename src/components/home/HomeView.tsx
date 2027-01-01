"use client";

import Link from "next/link";
import { useBetween, useLeague, useLive, useMyDuel } from "@/stores/league-provider";
import { benchTab } from "@/components/duel/BenchOrder";
import { DuelPitch } from "@/components/duel/DuelPitch";
import { Changes, DuelList, NextUp, Stakes, TopScorers, Watching } from "@/components/duel/Panels";
import { FixtureStrip } from "@/components/matches/Fixtures";
import { LiveFeed } from "@/components/matches/Timeline";
import { Tabs } from "@/components/shared/Tabs";
import { LatestNews } from "@/components/transfers/News";
import { NewSignings } from "@/components/transfers/Signings";
import { UpdateList } from "@/components/transfers/Updates";
import { LastRound, NextDuel } from "./NextDuel";
import { NextStep } from "./NextStep";

export function HomeView() {
  const mine = useMyDuel();
  const told = useLeague((s) => Object.values(s.timelines).some((l) => l.length > 0));
  const duels = useLive((d) => d.duels);
  const next = useBetween();
  return (
    <div className="stage">
      <div className="stage-main">
        <NewSignings />
        {next ? <><NextDuel next={next} />{mine && <LastRound duel={mine} />}</> : (
          <>
            <NextStep />
            <FixtureStrip />
            {mine ? <DuelPitch duel={mine} /> : <p className="empty">אין לך עימות במחזור הזה.</p>}
          </>
        )}
      </div>
      <aside className="stage-side">
        <Tabs
          label="מידע על המחזור"
          first={next ? "updates" : undefined}
          tabs={[
            { id: "now", label: "עכשיו", content: <>{told ? <><h2>מה קורה במגרשים</h2><LiveFeed start="league" step={6} /></> : <><h2>שערים ובישולים</h2><Changes /></>}{mine && <><h2>מה עוד יכול להשתנות</h2><Stakes duel={mine} /></>}</> },
            benchTab(mine),
            { id: "league", label: "הליגה", content: <><h2>שאר העימותים</h2><DuelList duels={duels.filter((d) => d !== mine)} /><h2>מובילי הנקודות</h2><TopScorers /></> },
            { id: "watch", label: "מעקב", content: <><h2>השחקנים במעקב</h2><Watching /><h2>מה הלאה</h2><NextUp /></> },
            { id: "updates", label: "עדכונים", content: <><h2>מה חדש בסגלים</h2><UpdateList limit={5} empty="אין כרגע עדכונים." /><h2>כותרות מעברים</h2><LatestNews limit={4} /><Link className="more" href="/transfers">לכל המעברים והעדכונים</Link></> },
          ]}
        />
      </aside>
    </div>
  );
}
