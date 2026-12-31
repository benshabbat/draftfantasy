"use client";

import { benchPlan, type BenchRow } from "@/lib/league/autosub";
import type { Duel, Side } from "@/lib/types";
import { useLive } from "@/stores/league-provider";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { PlayerRow } from "@/components/shared/PlayerRow";

/** מי עולה מהספסל, באיזה סדר ובמקום מי, בשני הצדדים */
export function BenchOrder({ duel }: { duel: Duel }) {
  if (duel.a.slots.length + duel.b.slots.length === 0) return <p className="empty">הספסלים ייחשפו אחרי הנעילה.</p>;
  return (
    <>
      <p className="empty">מחליף עולה רק במקום שחקן שלא שיחק אפילו דקה, אחרי שהמשחק שלו נגמר, ורק אם נשארים לפחות 3 מגנים, 2 קשרים וחלוץ.</p>
      <Bench side={duel.a} tone="mine" />
      <Bench side={duel.b} tone="rival" />
    </>
  );
}

function Bench({ side, tone }: { side: Side; tone: "mine" | "rival" }) {
  const players = useLive((d) => d.players);
  const rows = benchPlan(side.slots, (id) => players[id]!);
  return (
    <section className="stake" data-side={tone}>
      <h3>{side.isMe ? "הספסל שלי" : <>הספסל של <bdi>{side.manager}</bdi></>}</h3>
      {rows.map((r) => <PlayerRow key={r.slot.id} id={r.slot.id} note={<Plan state={r.state} />} end={r.order ?? "ש"} />)}
    </section>
  );
}

function Plan({ state }: { state: BenchRow["state"] }) {
  const players = useLive((d) => d.players);
  const name = (id: number) => <PlayerName key={id} id={id} name={players[id]?.name ?? ""} />;
  switch (state.kind) {
    case "in": return <>{state.pending ? "אמור להיכנס במקום" : "נכנס במקום"} {name(state.for)}</>;
    case "skipped": return "לא שיחק, אז מדלגים עליו";
    case "covers": return state.all ? "ייכנס במקום כל שחקן שדה שלא ישחק" : <>ייכנס אם לא ישחק: {state.ids.map(name)}</>;
    case "waits": return "רק אם יחסר יותר משחקן אחד";
    case "idle": return "לא ייכנס, כל מי שהוא יכול להחליף כבר שיחק";
  }
}
