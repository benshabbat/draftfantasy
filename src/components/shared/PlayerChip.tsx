"use client";

import type { ComponentProps, ReactNode } from "react";
import { fmtTime, POS_NAME, XI_NAME } from "@/lib/format";
import type { SideTone } from "@/lib/league/duel";
import { hasStarted } from "@/lib/league/fixtures";
import type { PlayerLive, Slot } from "@/lib/types";
import { usePlayer, useXiRole } from "@/stores/league-provider";
import { Crest } from "./Crest";
import { Ball, Boot, Card } from "./marks";
import { PlayerButton } from "./PlayerButton";
import { PlayerIcon } from "./PlayerIcon";
import { PosTag } from "./PosTag";
import { Min } from "./text";

/** שחקן על מגרש: התמונה עם מה שעליה, והשם על שלט. כל המגרשים באתר מציגים אותו כך. */
export const Chip = ({ name, on, children, ...rest }: Omit<ComponentProps<typeof PlayerButton>, "className"> & { name: string; on: ReactNode }) => (
  <PlayerButton {...rest} className="chip">
    <span className="chip-shirt">{on}</span>
    <span className="plate"><strong dir="ltr">{name}</strong>{children}</span>
  </PlayerButton>
);

/** הניקוד, ממתי שהמשחק התחיל. ה-key גורם למספר לקפוץ כשהוא משתנה. */
export const Points = ({ player: p }: { player: PlayerLive }) => hasStarted(p) && <b key={p.points}><bdi dir="ltr">{p.points}</bdi></b>;

/** המקום בתור העלייה מהספסל. 0: לא בתור. */
export const BenchPlace = ({ n }: { n: number }) => n > 0 && <em title={`מקום ${n} בתור העלייה מהספסל`}>{n}</em>;

/** order: המקום בתור העלייה מהספסל. 0 כשאין. */
export function PlayerChip({ slot, side, order = 0 }: { slot: Slot; side: SideTone; order?: number }) {
  const p = usePlayer(slot.id);
  const xi = useXiRole(p);
  if (!p) return null;

  const waiting = !hasStarted(p);
  const unused = p.phase === "live" && p.minutes === 0;
  const off = p.phase === "live" && p.minutes > 0 && !p.onPitch;
  const flag = slot.sub === "out" ? "יוצא" : slot.sub === "in" ? (slot.pending ? "אמור להיכנס" : "נכנס") : unused ? "לא על הדשא" : off ? "הוחלף" : null;

  return (
    <Chip
      id={p.id} name={p.name} data-side={side} data-phase={p.phase} data-xi={xi ?? undefined} data-dim={waiting || unused || slot.sub === "out" || undefined}
      aria-label={`${p.name}, ${p.team}, ${POS_NAME[p.type]}, ${waiting ? (xi ? `${XI_NAME[xi]} היום` : "עוד לא שיחק") : `${p.points} נקודות`}${flag ? `, ${flag}` : ""}${order ? `, מחליף מספר ${order}` : ""}`}
      on={<><PlayerIcon player={p} /><Crest team={p.team} /><Points player={p} /><PosTag type={p.type} id={p.id} short /><Pips player={p} /><BenchPlace n={slot.sub === null ? order : 0} /></>}
    >
      <small>
        {flag ?? (xi && p.kickoff ? <><b>{XI_NAME[xi]}</b> {fmtTime(p.kickoff)}</> : p.phase === "pre" && p.kickoff ? <><Crest team={p.opponent} /><bdi>{p.opponent}</bdi> {fmtTime(p.kickoff)}</>
          : p.phase === "none" ? "לא משחק" : <Min n={p.minutes} />)}
      </small>
    </Chip>
  );
}

/** סימן אחד לכל סוג, ומספר כשיש יותר מאחד */
const Tally = ({ n, children }: { n: number; children: ReactNode }) => n > 0 && <span className="tally">{children}{n > 1 && <b>{n}</b>}</span>;

export function Pips({ player: p }: { player: PlayerLive }) {
  if (!p.goals && !p.assists && !p.yellow && !p.red && !p.ownGoals) return null;
  return (
    <span className="pips" aria-hidden>
      <Tally n={p.goals}><Ball /></Tally>
      <Tally n={p.assists}><Boot /></Tally>
      <Tally n={p.ownGoals}><Ball own /></Tally>
      <Tally n={p.red ? 0 : p.yellow}><Card kind="yellow" /></Tally>
      <Tally n={p.red}><Card kind="red" /></Tally>
    </span>
  );
}
