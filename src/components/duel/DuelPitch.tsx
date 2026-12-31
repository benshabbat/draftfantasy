"use client";

import { effectiveXI } from "@/lib/league/autosub";
import type { Duel, Pos, Side } from "@/lib/types";
import { useLive } from "@/stores/league-provider";
import { PlayerChip } from "@/components/shared/PlayerChip";
import { Boards, Scoreline } from "./Score";
import { Stands } from "./Stands";

const LINES: Pos[] = [1, 2, 3, 4];
type Tone = "mine" | "rival";

export function DuelPitch({ duel }: { duel: Duel }) {
  return (
    <section className="arena" data-neutral={!duel.a.isMe || undefined} aria-label={`${duel.a.manager} נגד ${duel.b.manager}`}>
      <div className="stands">
        <Stands key={duel.id} mine={duel.a.projected} rival={duel.b.projected} />
        <Scoreline key={`s${duel.id}`} duel={duel} />
      </div>
      <Boards duel={duel} />
      {duel.a.slots.length + duel.b.slots.length === 0 ? (
        <p className="empty arena-empty">ההרכבים ייחשפו אחרי הנעילה.</p>
      ) : (
        <>
          <div className="pitch">
            <div className="turf"><Markings /></div>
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

function Half({ side, tone }: { side: Side; tone: Tone }) {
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

function Bench({ side, tone }: { side: Side; tone: Tone }) {
  const players = useLive((d) => d.players);
  const on = new Set(effectiveXI(side.slots).map((s) => s.id));
  const queue = side.slots.filter((s) => !s.starter && players[s.id]?.type !== 1).map((s) => s.id);
  return (
    <div className="bench" data-side={tone}>
      <h3>{side.isMe ? "הספסל שלי" : <>הספסל של <bdi>{side.manager}</bdi></>}</h3>
      <div>{side.slots.filter((s) => !on.has(s.id)).map((s) => <PlayerChip key={s.id} slot={s} side={tone} order={queue.indexOf(s.id) + 1} />)}</div>
    </div>
  );
}

/** קווי המגרש. אותו ציור מסתובב לאורך במסך צר. */
function Markings() {
  return (
    <svg className="markings" viewBox="0 0 1050 680" preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="14" y="14" width="1022" height="652" vectorEffect="non-scaling-stroke" />
        <path d="M525 14V666" vectorEffect="non-scaling-stroke" />
        <circle cx="525" cy="340" r="92" vectorEffect="non-scaling-stroke" />
        <path d="M14 138H179V542H14M14 248H69V432H14M1036 138H871V542H1036M1036 248H981V432H1036" vectorEffect="non-scaling-stroke" />
        <path d="M179 267A92 92 0 0 1 179 413M871 267A92 92 0 0 0 871 413" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}
