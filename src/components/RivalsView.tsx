"use client";

import { useLeague, useLive } from "@/stores/league-provider";
import { DuelPitch } from "./DuelPitch";
import { DuelList, LeagueTable, Moves, Stakes } from "./Panels";
import { Tabs } from "./Tabs";

export function RivalsView() {
  const duels = useLive((d) => d.duels);
  const picked = useLeague((s) => s.duelId);
  const select = useLeague((s) => s.selectDuel);
  const duel = duels.find((d) => d.id === picked) ?? duels.find((d) => !d.a.isMe) ?? duels[0];
  return (
    <>
      <h1 className="sr">יריבים</h1>
      <div className="picker"><DuelList duels={duels} selected={duel?.id} onSelect={select} /></div>
      <div className="stage">
        <div className="stage-main">{duel && <DuelPitch duel={duel} />}</div>
        <aside className="stage-side">
          <Tabs
            label="מידע על הליגה"
            tabs={[
              { id: "table", label: "טבלה", content: <><h2>אם המחזור נגמר עכשיו</h2><LeagueTable /></> },
              { id: "moves", label: "חילופים", content: <><h2>חילופים אחרונים בליגה</h2><Moves /></> },
              { id: "stakes", label: "מה יכול להשתנות", content: duel ? <Stakes duel={duel} /> : null },
            ]}
          />
        </aside>
      </div>
    </>
  );
}
