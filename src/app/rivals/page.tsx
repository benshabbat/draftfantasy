"use client";

import { useState } from "react";
import { DuelPitch } from "@/components/DuelPitch";
import { DuelList, LeagueTable, Moves } from "@/components/Panels";
import { Screen } from "@/components/Screen";

export default function Rivals() {
  const [picked, setPicked] = useState<string>();
  return (
    <Screen>
      {(s) => {
        const duel = s.duels.find((d) => d.id === picked) ?? s.duels.find((d) => !d.a.isMe) ?? s.duels[0];
        return (
          <>
            <div className="page"><h1>יריבים</h1><DuelList state={s} selected={duel?.id} onSelect={setPicked} /></div>
            {duel && <DuelPitch duel={duel} state={s} />}
            <div className="grid two">
              <section><h2>הטבלה אם המחזור נגמר עכשיו</h2><LeagueTable state={s} /></section>
              <section><h2>חילופים אחרונים בליגה</h2><Moves state={s} /></section>
            </div>
          </>
        );
      }}
    </Screen>
  );
}
