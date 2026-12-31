"use client";

import { LINES } from "@/lib/format";
import { benchOrder, effectiveXI } from "@/lib/league/autosub";
import { lineupsHidden, type SideTone } from "@/lib/league/duel";
import type { Duel, Side } from "@/lib/types";
import { useLive } from "@/stores/league-provider";
import { OwnerName } from "@/components/shared/Owner";
import { PlayerChip } from "@/components/shared/PlayerChip";
import { PitchLines } from "@/components/shared/svg";
import { Boards, Scoreline } from "./Score";
import { Stands } from "./Stands";

export function DuelPitch({ duel }: { duel: Duel }) {
  return (
    <section className="arena" data-neutral={!duel.a.isMe || undefined} aria-label={`${duel.a.manager} נגד ${duel.b.manager}`}>
      <div className="stands">
        <Stands key={duel.id} mine={duel.a.projected} rival={duel.b.projected} />
        <Scoreline key={`s${duel.id}`} duel={duel} />
      </div>
      <Boards duel={duel} />
      {lineupsHidden(duel) ? (
        <p className="empty arena-empty">ההרכבים ייחשפו אחרי הנעילה.</p>
      ) : (
        <>
          <div className="pitch">
            <div className="turf"><PitchLines className="markings" /></div>
            <Half side={duel.a} tone="mine" />
            <Half side={duel.b} tone="rival" />
          </div>
          <div className="benches">
            <Bench side={duel.a} tone="mine" />
            <Bench side={duel.b} tone="rival" />
          </div>
        </>
      )}
    </section>
  );
}

function Half({ side, tone }: { side: Side; tone: SideTone }) {
  const players = useLive((d) => d.players);
  const xi = effectiveXI(side.slots);
  return (
    <div className="half" data-side={tone}>
      {LINES.map((line) => (
        <div className="line" key={line}>
          {xi.filter((s) => players[s.id]?.type === line).map((s) => <PlayerChip key={s.id} slot={s} side={tone} />)}
        </div>
      ))}
    </div>
  );
}

function Bench({ side, tone }: { side: Side; tone: SideTone }) {
  const players = useLive((d) => d.players);
  const on = new Set(effectiveXI(side.slots).map((s) => s.id));
  const order = benchOrder(side.slots, (id) => players[id]?.type);
  return (
    <div className="bench" data-side={tone}>
      <h3>הספסל <OwnerName owner={side} of /></h3>
      <div>{side.slots.filter((s) => !on.has(s.id)).map((s) => <PlayerChip key={s.id} slot={s} side={tone} order={order.get(s.id)} />)}</div>
    </div>
  );
}
