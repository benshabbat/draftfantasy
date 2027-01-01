"use client";

import { useState } from "react";
import { waiverRan } from "@/lib/league/round";
import { canPlay } from "@/lib/player/availability";
import { RECENT_ROUNDS, roleOf } from "@/lib/player/role";
import { DUTIES, DUTY_NAME, dutyText, isTaker } from "@/lib/player/set-pieces";
import type { Duty, DutyKind, SetPieceTeam } from "@/lib/types";
import { useFindPlayer, useLeague, useLive, useOwner, usePlayer } from "@/stores/league-provider";
import { Crest, TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { MarketPending } from "@/components/shared/MarketPending";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon, PlayerLabel } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { RoleTag } from "@/components/shared/RoleTag";
import { Check, Segmented } from "@/components/shared/ui";
import { LockedTag } from "./LockedTag";

/** סימון קצר ליד שם: מה הוא בועט ובאיזה מקום בתור. מלא = בועט כרגע. */
export function DutyBadges({ duties }: { duties: Duty[] }) {
  const list = duties.filter(isTaker);
  if (!list.length) return null;
  return (
    <span className="duties">
      {list.map((d) => {
        const label = `${DUTY_NAME[d.kind]}: ${dutyText(d)}`;
        return <span key={d.kind} role="img" aria-label={label} title={label} data-acting={d.acting || undefined}><Icon name={d.kind} />{!d.acting && d.order}</span>;
      })}
    </span>
  );
}

export function SetPieceBoard() {
  const market = useLeague((s) => s.market);
  const find = useFindPlayer();
  const [kind, setKind] = useState<DutyKind | null>(null);
  const [onlyRegular, setOnlyRegular] = useState(false);
  if (!market) return <MarketPending loading="טוען את רשימת הבועטים" failed="רשימת הבועטים לא נטענה." />;
  if (!market.setPieces.some((t) => t.penalties.length + t.corners.length + t.freeKicks.length)) {
    return <p className="empty">רשימת הבועטים לא זמינה כרגע. היא מגיעה מ-FPL הרגיל, וננסה שוב בעוד כמה דקות.</p>;
  }
  const free = market.freeTakers.filter((id) => {
    const p = find(id);
    if (onlyRegular && !(p && canPlay(p.status) && roleOf(p)?.id === "regular")) return false;
    return !kind || p?.duties.some((d) => d.kind === kind && isTaker(d));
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
        <span>{RECENT_ROUNDS} המשחקים האחרונים, האחרון מימין.</span>
      </p>
      <section className="picks">
        <h2>פנויים שבועטים</h2>
        <Check checked={onlyRegular} onChange={() => setOnlyRegular((v) => !v)}>רק מי שפותח קבוע</Check>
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
  const ran = useLive((d) => d.next !== null && waiverRan(d.next, d.updatedAt));
  if (!p) return null;
  return (
    <PlayerButton id={id} className="taker">
      <PlayerIcon player={p} />
      <span className="who"><PlayerLabel player={p} /><small><TeamName team={p.team} />, כושר {p.form.toFixed(1)}</small><RoleTag p={p} withStarts />{p.locked && ran && <span className="tags"><LockedTag /></span>}</span>
      <DutyBadges duties={kind ? p.duties.filter((d) => d.kind === kind) : p.duties} />
    </PlayerButton>
  );
}

function Club({ t, kinds }: { t: SetPieceTeam; kinds: DutyKind[] }) {
  return (
    <article className="club">
      <h3><Crest team={t.team} />{t.name}</h3>
      <dl className="lined">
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
  if (!p) return null;
  return (
    <PlayerButton id={id} data-tone={tone} data-out={!canPlay(p.status) || undefined} data-acting={p.duties.some((d) => d.kind === kind && d.acting) || undefined}>
      <span><bdi>{p.name}</bdi> <PosTag type={p.type} id={p.id} /></span>
      <RoleTag p={p} withStarts />
      <small><OwnerTag ownerId={p.ownerId} locked={p.locked} /></small>
    </PlayerButton>
  );
}
