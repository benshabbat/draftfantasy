"use client";

import { useState } from "react";
import { canPlay } from "@/lib/player/availability";
import { roleOf } from "@/lib/player/role";
import { DUTIES, DUTY_NAME } from "@/lib/player/set-pieces";
import type { Duty, DutyKind, SetPieceTeam } from "@/lib/types";
import { useLeague, useOwner, usePlayer } from "@/stores/league-provider";
import { Crest, TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerIcon, PlayerLabel } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { RoleTag } from "@/components/shared/RoleTag";
import { Segmented } from "@/components/shared/ui";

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
  const [onlyRegular, setOnlyRegular] = useState(false);
  if (!market) return <p className="empty">טוען את רשימת הבועטים</p>;
  if (!market.setPieces.some((t) => t.penalties.length + t.corners.length + t.freeKicks.length)) {
    return <p className="empty">רשימת הבועטים לא זמינה כרגע. היא מגיעה מ-FPL הרגיל, וננסה שוב בעוד כמה דקות.</p>;
  }
  const free = market.freeTakers.filter((id) => {
    const p = pool?.[id];
    if (onlyRegular && !(p && canPlay(p.status) && roleOf(p)?.id === "regular")) return false;
    return !kind || p?.duties.some((d) => d.kind === kind && (d.acting || d.order <= 2));
  });

  return (
    <>
      <Segmented<DutyKind | null> label="סוג הבעיטה" options={[{ id: null, label: "הכול" }, ...DUTIES.map((k) => ({ id: k, label: DUTY_NAME[k] }))]} value={kind} onChange={setKind} />
      <p className="legend">
        {DUTIES.map((k) => <span key={k}><Icon name={k} />{DUTY_NAME[k]}</span>)}
        <span>תג מלא: בועט כרגע. 2: שני בתור.</span>
      </p>
      <p className="legend">
        <span><span className="starts"><i data-on="start" /></span>פתח</span>
        <span><span className="starts"><i data-on="sub" /></span>נכנס מהספסל</span>
        <span><span className="starts"><i /></span>לא שיחק</span>
        <span>5 המשחקים האחרונים, האחרון מימין.</span>
      </p>
      <section className="picks">
        <h2>פנויים שבועטים</h2>
        <label className="only"><input type="checkbox" checked={onlyRegular} onChange={() => setOnlyRegular((v) => !v)} />רק מי שפותח קבוע</label>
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
      <span><PlayerLabel player={p} /><small><TeamName team={p.team} />, כושר {p.form.toFixed(1)}</small><RoleTag p={p} withStarts /></span>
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
  const { tone } = useOwner(p?.ownerId);
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  const out = !canPlay(p.status);
  return (
    <button onClick={() => openPlayer(id)} data-tone={tone} data-out={out || undefined}
      data-acting={p.duties.some((d) => d.kind === kind && d.acting) || undefined}>
      <span><bdi>{p.name}</bdi> <PosTag type={p.type} id={p.id} /></span>
      <RoleTag p={p} withStarts />
      <small><OwnerTag ownerId={p.ownerId} /></small>
    </button>
  );
}
