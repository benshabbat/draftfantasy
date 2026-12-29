"use client";

import { useLeague, useLive } from "@/stores/league-provider";
import { DuelPitch } from "./DuelPitch";
import { DuelList, LeagueTable, Moves } from "./Panels";

export function RivalsView() {
  const duels = useLive((d) => d.duels);
  const picked = useLeague((s) => s.duelId);
  const select = useLeague((s) => s.selectDuel);
  const duel = duels.find((d) => d.id === picked) ?? duels.find((d) => !d.a.isMe) ?? duels[0];
  return (
    <>
      <div className="page"><h1>יריבים</h1><DuelList duels={duels} selected={duel?.id} onSelect={select} /></div>
      {duel && <DuelPitch duel={duel} />}
      <div className="grid two">
        <section><h2>הטבלה אם המחזור נגמר עכשיו</h2><LeagueTable /></section>
        <section><h2>חילופים אחרונים בליגה</h2><Moves /></section>
      </div>
    </>
  );
}
