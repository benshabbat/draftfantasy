"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLeague, useLive } from "@/stores/league-provider";
import { Tabs } from "@/components/shared/Tabs";
import { Segmented } from "@/components/shared/ui";
import { UpdateList } from "@/components/transfers/Updates";
import { BenchOrder } from "./BenchOrder";
import { DuelPitch } from "./DuelPitch";
import { DuelList, LeagueTable, Moves, Stakes } from "./Panels";
import { RivalProfileView } from "./RivalProfile";

type View = "duels" | "about" | "table";
const duelsTab = { id: "duels", label: "עימותים" } as const, about = { id: "about", label: "הכר את היריב" } as const;

export function RivalsView() {
  const duels = useLive((d) => d.duels);
  const picked = useLeague((s) => s.duelId);
  const select = useLeague((s) => s.selectDuel);
  const duel = duels.find((d) => d.id === picked) ?? duels.find((d) => !d.a.isMe) ?? duels[0];
  // במסך צר הטבלה נמצאת מתחת לכל המגרש, אז יש לה כפתור למעלה
  const [view, setView] = useState<View>("duels");
  // הקישור ממסך הבית פותח ישר את היריב הבא
  useEffect(() => { if (location.hash === "#about") setView("about"); }, []);
  return (
    <div className="rivals" data-view={view}>
      <h1 className="sr">יריבים</h1>
      <div className="narrow-only"><Segmented<View> label="תצוגה" options={[duelsTab, about, { id: "table", label: "טבלה" }]} value={view} onChange={setView} />{view === "table" && <section className="panel"><LeagueTable /></section>}</div>
      <div className="wide-only"><Segmented<View> label="תצוגה" options={[duelsTab, about]} value={view === "table" ? "duels" : view} onChange={setView} /></div>
      {view === "about" ? <RivalProfileView /> : <>
      <div className="picker"><DuelList duels={duels} selected={duel?.id} onSelect={select} /></div>
      <div className="stage">
        <div className="stage-main">{duel && <DuelPitch duel={duel} />}</div>
        <aside className="stage-side">
          <Tabs
            label="מידע על הליגה"
            tabs={[
              { id: "table", label: "טבלה", content: <LeagueTable /> },
              { id: "bench", label: "ספסל", content: duel ? <><h2>מי עולה מהספסל</h2><BenchOrder duel={duel} /></> : null },
              { id: "squads", label: "כשירות", content: <><h2>מה חדש בשני הסגלים</h2><UpdateList owners={duel ? [duel.a.entryId, duel.b.entryId] : []} empty="אין פציעות, מעברים או חילופים בסגלים האלה." /></> },
              { id: "moves", label: "חילופים", content: <><h2>חילופים אחרונים בליגה</h2><Moves /><Link className="more" href="/moves">לכל החילופים והבקשות</Link></> },
              { id: "stakes", label: "מה עוד", content: duel ? <Stakes duel={duel} /> : null },
            ]}
          />
        </aside>
      </div>
      </>}
    </div>
  );
}
