"use client";

import { useState } from "react";
import { DUTIES, DUTY_NAME } from "@/lib/set-pieces";
import type { Duty, DutyKind, SetPieceTeam } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { Crest, TeamName } from "./Crest";
import { Icon } from "./icons";
import { PlayerIcon } from "./PlayerIcon";
import { PosTag } from "./PosTag";

/** סימון קצר ליד שם: מה הוא בועט ובאיזה מקום בתור. מלא = בועט כרגע. */
export function DutyBadges({ duties }: { duties: Duty[] }) {
  const list = duties.filter((d) => d.acting || d.order <= 2);
  if (!list.length) return null;
  return (
    <span className="duties">
      {list.map((d) => {
        const label = `${DUTY_NAME[d.kind]}: ${d.acting ? "בועט כרגע" : `מקום ${d.order} בתור`}`;
        return <span key={d.kind} role="img" aria-label={label} title={label} data-acting={d.acting || undefined}><Icon name={d.kind} />{!d.acting && d.order}</span>;
      })}
    </span>
  );
}

export function SetPieceBoard() {
  const market = useLeague((s) => s.market);
  const pool = useLeague((s) => s.pool);
  const [kind, setKind] = useState<DutyKind | null>(null);
  if (!market) return <p className="empty">טוען את רשימת הבועטים</p>;
  if (!market.setPieces.some((t) => t.penalties.length + t.corners.length + t.freeKicks.length)) {
    return <p className="empty">רשימת הבועטים לא זמינה כרגע. היא מגיעה מ-FPL הרגיל, וננסה שוב בעוד כמה דקות.</p>;
  }
  const free = market.freeTakers.filter((id) => !kind || pool?.[id]?.duties.some((d) => d.kind === kind && (d.acting || d.order <= 2)));

  return (
    <>
      <div className="segmented" role="group" aria-label="סוג הבעיטה">
        <button aria-pressed={kind === null} onClick={() => setKind(null)}>הכול</button>
        {DUTIES.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{DUTY_NAME[k]}</button>)}
      </div>
      <p className="legend">
        {DUTIES.map((k) => <span key={k}><Icon name={k} />{DUTY_NAME[k]}</span>)}
        <span>תג מלא: בועט כרגע. 2: שני בתור.</span>
      </p>
      <section className="picks">
        <h2>פנויים שבועטים</h2>
        {free.length ? <div className="takers">{free.map((id) => <Taker key={id} id={id} kind={kind} />)}</div> : <p className="empty">אין כרגע פנוי כזה.</p>}
      </section>
      <section className="picks">
        <h2>כל הקבוצות</h2>
        <div className="clubs">{market.setPieces.map((t) => <Club key={t.teamId} t={t} kinds={kind ? [kind] : DUTIES} />)}</div>
      </section>
    </>
  );
}

function Taker({ id, kind }: { id: number; kind: DutyKind | null }) {
  const p = usePlayer(id);
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  return (
    <button className="taker" onClick={() => openPlayer(id)}>
      <PlayerIcon player={p} />
      <span><strong><bdi>{p.name}</bdi> <PosTag type={p.type} /></strong><small><TeamName team={p.team} />, כושר {p.form.toFixed(1)}</small></span>
      <DutyBadges duties={kind ? p.duties.filter((d) => d.kind === kind) : p.duties} />
    </button>
  );
}

function Club({ t, kinds }: { t: SetPieceTeam; kinds: DutyKind[] }) {
  return (
    <article className="club">
      <h3><Crest team={t.team} />{t.name}</h3>
      <dl>
        {kinds.map((k) => (
          <div key={k}>
            <dt title={DUTY_NAME[k]}><Icon name={k} /><span className="sr">{DUTY_NAME[k]}</span></dt>
            <dd>{t[k].length ? t[k].slice(0, 3).map((id) => <ClubTaker key={id} id={id} kind={k} />) : <small>לא ידוע</small>}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function ClubTaker({ id, kind }: { id: number; kind: DutyKind }) {
  const p = usePlayer(id);
  const owner = useLeague((s) => (p?.ownerId ? s.data?.managers[p.ownerId] : undefined));
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  const out = p.status !== "a" && p.status !== "d";
  return (
    <button onClick={() => openPlayer(id)} data-tone={owner ? (owner.isMe ? "mine" : "league") : "free"} data-out={out || undefined}
      data-acting={p.duties.some((d) => d.kind === kind && d.acting) || undefined}>
      <bdi>{p.name}</bdi> <PosTag type={p.type} /> <small>{out ? "לא כשיר" : owner ? (owner.isMe ? "שלי" : <bdi>{owner.manager}</bdi>) : "פנוי"}</small>
    </button>
  );
}
