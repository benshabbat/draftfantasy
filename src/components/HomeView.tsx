"use client";

import Link from "next/link";
import { useLive, useMyDuel } from "@/stores/league-provider";
import { DuelPitch } from "./DuelPitch";
import { FixtureStrip } from "./Fixtures";
import { LatestNews } from "./News";
import { Changes, DuelList, NextUp, Stakes, TopScorers, Watching } from "./Panels";
import { Tabs } from "./Tabs";

export function HomeView() {
  const mine = useMyDuel();
  const duels = useLive((d) => d.duels);
  return (
    <div className="stage">
      <div className="stage-main">
        <FixtureStrip />
        {mine ? <DuelPitch duel={mine} /> : <p className="empty">אין לך עימות במחזור הזה.</p>}
      </div>
      <aside className="stage-side">
        <Tabs
          label="מידע על המחזור"
          tabs={[
            { id: "now", label: "עכשיו", content: <><h2>שערים ובישולים</h2><Changes />{mine && <><h2>מה עוד יכול להשתנות</h2><Stakes duel={mine} /></>}</> },
            { id: "league", label: "הליגה", content: <><h2>שאר העימותים</h2><DuelList duels={duels.filter((d) => d !== mine)} /><h2>מובילי הנקודות</h2><TopScorers /></> },
            { id: "watch", label: "מעקב", content: <><h2>השחקנים במעקב</h2><Watching /><h2>מה הלאה</h2><NextUp /></> },
            { id: "news", label: "חדשות", content: <><h2>חדשות מעברים</h2><LatestNews limit={8} /><Link className="more" href="/news">לכל החדשות</Link></> },
          ]}
        />
      </aside>
    </div>
  );
}
