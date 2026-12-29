"use client";

import Link from "next/link";
import { useLive, useMyDuel } from "@/stores/league-provider";
import { DuelPitch } from "./DuelPitch";
import { FixtureStrip } from "./Fixtures";
import { LatestNews } from "./News";
import { Changes, DuelList, NextUp, TopScorers, Watching } from "./Panels";

export function HomeView() {
  const mine = useMyDuel();
  const duels = useLive((d) => d.duels);
  return (
    <>
      <FixtureStrip />
      {mine ? <DuelPitch duel={mine} /> : <p className="empty">אין לך עימות במחזור הזה.</p>}
      <div className="grid">
        <section><h2>מה קורה עכשיו</h2><Changes /></section>
        <section><h2>שאר העימותים</h2><DuelList duels={duels.filter((d) => d !== mine)} /><Link className="more" href="/rivals">לכל הסגלים והטבלה</Link></section>
        <section><h2>מובילי הנקודות</h2><TopScorers /></section>
        <section className="wide"><h2>חדשות מעברים</h2><LatestNews limit={5} /><Link className="more" href="/news">לכל החדשות</Link></section>
        <div className="stack">
          <section><h2>במעקב</h2><Watching /></section>
          <section><h2>מה הלאה</h2><NextUp /></section>
        </div>
      </div>
    </>
  );
}
