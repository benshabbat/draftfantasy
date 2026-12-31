"use client";

import { benchPlan, type BenchRow } from "@/lib/league/autosub";
import { lineupsHidden, type SideTone } from "@/lib/league/duel";
import type { Duel, Side } from "@/lib/types";
import { useLive } from "@/stores/league-provider";
import { OwnerName } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { PlayerRow } from "@/components/shared/PlayerRow";
import type { Tab } from "@/components/shared/Tabs";

export const benchTab = (duel: Duel | undefined): Tab => ({ id: "bench", label: "ספסל", content: duel ? <><h2>מי עולה מהספסל</h2><BenchOrder duel={duel} /></> : null });

/** מי עולה מהספסל, באיזה סדר ובמקום מי, בשני הצדדים */
function BenchOrder({ duel }: { duel: Duel }) {
  if (lineupsHidden(duel)) return <p className="empty">הספסלים ייחשפו אחרי הנעילה.</p>;
  return (
    <>
      <p className="empty">מחליף עולה רק במקום שחקן שלא שיחק אפילו דקה, אחרי שהמשחק שלו נגמר, ורק אם נשארים לפחות 3 מגנים, 2 קשרים וחלוץ.</p>
      <Bench side={duel.a} tone="mine" />
      <Bench side={duel.b} tone="rival" />
    </>
  );
}

function Bench({ side, tone }: { side: Side; tone: SideTone }) {
  const players = useLive((d) => d.players);
  const rows = benchPlan(side.slots, (id) => players[id]!);
  return (
    <section className="stake" data-side={tone}>
      <h3>הספסל <OwnerName owner={side} of /></h3>
      {rows.map((r) => <PlayerRow key={r.slot.id} id={r.slot.id} note={<Plan state={r.state} />} end={r.order ?? "ש"} />)}
    </section>
  );
}

function Plan({ state }: { state: BenchRow["state"] }) {
  const name = (id: number) => <PlayerName key={id} id={id} />;
  switch (state.kind) {
    case "in": return <>{state.pending ? "אמור להיכנס במקום" : "נכנס במקום"} {name(state.for)}</>;
    case "skipped": return "לא שיחק, אז מדלגים עליו";
    case "covers": return state.all ? "ייכנס במקום כל שחקן שדה שלא ישחק" : <>ייכנס אם לא ישחק: {state.ids.map(name)}</>;
    case "waits": return "רק אם יחסר יותר משחקן אחד";
    case "idle": return "לא ייכנס, כל מי שהוא יכול להחליף כבר שיחק";
  }
}
