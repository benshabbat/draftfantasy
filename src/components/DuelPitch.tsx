"use client";

import { effectiveXI } from "@/lib/autosub";
import type { Duel, LiveState, Pos, Side } from "@/lib/types";
import { PlayerChip } from "./PlayerChip";

const LINES: Pos[] = [1, 2, 3, 4];

export function DuelPitch({ duel, state }: { duel: Duel; state: LiveState }) {
  return (
    <section className="duel" data-neutral={!duel.a.isMe || undefined} aria-label={`${duel.a.manager} נגד ${duel.b.manager}`}>
      <Scoreline duel={duel} />
      {duel.a.slots.length + duel.b.slots.length === 0 ? (
        <p className="empty">ההרכבים ייחשפו אחרי הנעילה.</p>
      ) : (
        <>
          <div className="pitch">
            <Markings />
            <Half side={duel.a} tone="mine" state={state} />
            <Half side={duel.b} tone="rival" state={state} />
          </div>
          <div className="benches">
            <Bench side={duel.a} tone="mine" state={state} />
            <Bench side={duel.b} tone="rival" state={state} />
          </div>
        </>
      )}
    </section>
  );
}

function Scoreline({ duel: { a, b } }: { duel: Duel }) {
  return (
    <div className="scoreline">
      <TeamHead side={a} tone="mine" />
      <div className="score" role="img" aria-label={`${a.manager} ${a.projected}, ${b.manager} ${b.projected}`}>
        <b key={`a${a.projected}`} data-side="mine">{a.projected}</b>
        <span aria-hidden>:</span>
        <b key={`b${b.projected}`} data-side="rival">{b.projected}</b>
      </div>
      <TeamHead side={b} tone="rival" />
    </div>
  );
}

function TeamHead({ side, tone }: { side: Side; tone: "mine" | "rival" }) {
  const subs = side.projected - side.score;
  const left = side.playing || side.toPlay
    ? [side.playing && `${side.playing} על הדשא`, side.toPlay && `${side.toPlay} עוד לא שיחקו`].filter(Boolean).join(", ")
    : "כולם סיימו";
  return (
    <div className="team-head" data-side={tone}>
      <h2><bdi>{side.manager}</bdi></h2>
      <p><bdi>{side.team}</bdi></p>
      <p className="left">{left}{subs !== 0 && <>, כולל <bdi>{subs > 0 ? "+" : ""}{subs}</bdi> מהספסל</>}</p>
    </div>
  );
}

function Half({ side, tone, state }: { side: Side; tone: "mine" | "rival"; state: LiveState }) {
  const xi = effectiveXI(side.slots);
  return (
    <div className="half" data-side={tone}>
      {LINES.map((line) => (
        <div className="line" key={line}>
          {xi.filter((s) => state.players[s.id]?.type === line).map((s) => (
            <PlayerChip key={s.id} slot={s} player={state.players[s.id]!} side={tone} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Bench({ side, tone, state }: { side: Side; tone: "mine" | "rival"; state: LiveState }) {
  const on = new Set(effectiveXI(side.slots).map((s) => s.id));
  const rest = side.slots.filter((s) => !on.has(s.id));
  return (
    <div className="bench" data-side={tone}>
      <h3>{tone === "mine" && side.isMe ? "הספסל שלי" : `הספסל של ${side.manager}`}</h3>
      <div>
        {rest.map((s) => state.players[s.id] && <PlayerChip key={s.id} slot={s} player={state.players[s.id]!} side={tone} />)}
      </div>
    </div>
  );
}

/** קווי המגרש. אותו ציור מסתובב לאורך במסך צר. */
function Markings() {
  return (
    <svg className="markings" viewBox="0 0 1050 680" preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke">
        <rect x="14" y="14" width="1022" height="652" vectorEffect="non-scaling-stroke" />
        <path d="M525 14V666" vectorEffect="non-scaling-stroke" />
        <circle cx="525" cy="340" r="92" vectorEffect="non-scaling-stroke" />
        <path d="M14 138H179V542H14M14 248H69V432H14M1036 138H871V542H1036M1036 248H981V432H1036" vectorEffect="non-scaling-stroke" />
        <path d="M179 267A92 92 0 0 1 179 413M871 267A92 92 0 0 0 871 413" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}
