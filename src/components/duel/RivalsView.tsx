"use client";

import Link from "next/link";
import { useLeague, useLive } from "@/stores/league-provider";
import { useHashView } from "@/components/shared/hooks";
import { Tabs } from "@/components/shared/Tabs";
import { ViewTabs } from "@/components/shared/ui";
import { UpdateList } from "@/components/transfers/Updates";
import { benchTab } from "./BenchOrder";
import { DuelPitch } from "./DuelPitch";
import { DuelList, LeagueTable, Moves, Stakes } from "./Panels";
import { RivalProfileView } from "./RivalProfile";

type View = "duels" | "about" | "table";

export function RivalsView() {
  const duels = useLive((d) => d.duels);
  const picked = useLeague((s) => s.duelId);
  const select = useLeague((s) => s.selectDuel);
  const duel = duels.find((d) => d.id === picked) ?? duels.find((d) => !d.a.isMe) ?? duels[0];
  // הקישור ממסך הבית פותח ישר את היריב הבא
  const [view, setView] = useHashView<View>("duels", "about");
  return (
    <div className="rivals" data-view={view}>
      <h1 className="sr">יריבים</h1>
      {/* במסך צר הטבלה נמצאת מתחת לכל המגרש, אז יש לה כפתור למעלה */}
      <ViewTabs options={[{ id: "duels", label: "עימותים" }, { id: "about", label: "הכר את היריב" }]} narrow={{ id: "table", label: "טבלה" }} value={view} onChange={setView}>
        {view === "table" && <section className="panel"><LeagueTable /></section>}
      </ViewTabs>
      {view === "about" ? <RivalProfileView /> : <>
      <div className="picker"><DuelList duels={duels} selected={duel?.id} onSelect={select} /></div>
      <div className="stage">
        <div className="stage-main">{duel && <DuelPitch duel={duel} />}</div>
        <aside className="stage-side">
          <Tabs
            label="מידע על הליגה"
            tabs={[
              { id: "table", label: "טבלה", content: <LeagueTable /> },
              benchTab(duel),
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
