"use client";

import { effectiveXI } from "@/lib/autosub";
import { signed } from "@/lib/format";
import { pendingFor } from "@/lib/pending";
import type { Duel, Pos, Side } from "@/lib/types";
import { useLeague, useLive } from "@/stores/league-provider";
import { PlayerChip } from "./PlayerChip";

const LINES: Pos[] = [1, 2, 3, 4];

export function DuelPitch({ duel }: { duel: Duel }) {
  return (
    <section className="duel" data-neutral={!duel.a.isMe || undefined} aria-label={`${duel.a.manager} נגד ${duel.b.manager}`}>
      <Scoreline duel={duel} />
      {duel.a.slots.length + duel.b.slots.length === 0 ? (
        <p className="empty">ההרכבים ייחשפו אחרי הנעילה.</p>
      ) : (
        <>
          <div className="pitch">
            <Markings />
            <Half side={duel.a} tone="mine" />
            <Half side={duel.b} tone="rival" />
          </div>
          <div className="benches">
            <Bench side={duel.a} tone="mine" />
            <Bench side={duel.b} tone="rival" />
          </div>
          <Stakes duel={duel} />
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
      <p className="left">{left}{subs !== 0 && <>, כולל <bdi>{signed(subs)}</bdi> מהספסל</>}</p>
    </div>
  );
}

function Half({ side, tone }: { side: Side; tone: "mine" | "rival" }) {
  const players = useLive((d) => d.players);
  const xi = effectiveXI(side.slots);
  return (
    <div className="half" data-side={tone}>
      {LINES.map((line) => (
        <div className="line" key={line}>
          {xi.filter((s) => players[s.id]?.type === line).map((s) => (
            <PlayerChip key={s.id} slot={s} side={tone} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Bench({ side, tone }: { side: Side; tone: "mine" | "rival" }) {
  const on = new Set(effectiveXI(side.slots).map((s) => s.id));
  const rest = side.slots.filter((s) => !on.has(s.id));
  return (
    <div className="bench" data-side={tone}>
      <h3>{tone === "mine" && side.isMe ? "הספסל שלי" : `הספסל של ${side.manager}`}</h3>
      <div>
        {rest.map((s) => <PlayerChip key={s.id} slot={s} side={tone} />)}
      </div>
    </div>
  );
}

/** מה עוד יכול להזיז את התוצאה בלי שער או בישול. מופיע רק כשיש מה להראות. */
function Stakes({ duel }: { duel: Duel }) {
  const players = useLive((d) => d.players);
  const list = (side: Side) =>
    effectiveXI(side.slots)
      .flatMap((s) => { const p = players[s.id]; return p ? pendingFor(p).filter((x) => x.kind !== "full").map((x) => ({ ...x, p })) : []; })
      .sort((a, b) => b.points - a.points);
  const [a, b] = [list(duel.a), list(duel.b)];
  if (a.length + b.length === 0) return null;
  return (
    <div className="stakes">
      <h3>מה עוד יכול להזיז את התוצאה</h3>
      <StakeList items={a} tone="mine" />
      <StakeList items={b} tone="rival" />
    </div>
  );
}

function StakeList({ items, tone }: { items: { p: { id: number; name: string }; kind: string; points: number; text: string }[]; tone: "mine" | "rival" }) {
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!items.length) return <p className="empty">אין כרגע.</p>;
  return (
    <ul data-side={tone}>
      {items.map((i) => (
        <li key={`${i.p.id}${i.kind}`}>
          <button onClick={() => openPlayer(i.p.id)}>
            <b dir="ltr" data-down={i.points < 0 || undefined}>{signed(i.points)}</b><strong><bdi>{i.p.name}</bdi></strong><span>{i.text}</span>
          </button>
        </li>
      ))}
    </ul>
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
