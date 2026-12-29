"use client";

import Link from "next/link";
import { DuelPitch } from "@/components/DuelPitch";
import { FixtureStrip } from "@/components/Fixtures";
import { NewsList } from "@/components/News";
import { Changes, DuelList, NextUp, TopScorers } from "@/components/Panels";
import { Screen } from "@/components/Screen";

export default function Home() {
  return (
    <Screen>
      {(s) => {
        const mine = s.duels.find((d) => d.a.isMe) ?? s.duels[0];
        return (
          <>
            <FixtureStrip state={s} />
            {mine ? <DuelPitch duel={mine} state={s} /> : <p className="empty">אין עימותים במחזור הזה.</p>}
            <div className="grid">
              <section><h2>מה קורה עכשיו</h2><Changes state={s} /></section>
              <section><h2>שאר העימותים</h2><DuelList state={{ ...s, duels: s.duels.filter((d) => d !== mine) }} /><Link className="more" href="/rivals">לכל הסגלים והטבלה</Link></section>
              <section><h2>מובילי הנקודות</h2><TopScorers state={s} /></section>
              <section className="wide"><h2>חדשות מעברים</h2><NewsList limit={5} /><Link className="more" href="/news">לכל החדשות</Link></section>
              <section><h2>מה הלאה</h2><NextUp state={s} /></section>
            </div>
          </>
        );
      }}
    </Screen>
  );
}
