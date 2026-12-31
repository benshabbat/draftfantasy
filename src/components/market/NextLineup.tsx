"use client";

import { fmtWhen, LINES, POS_NAME } from "@/lib/format";
import { effectiveXI } from "@/lib/league/autosub";
import type { SideTone } from "@/lib/league/duel";
import { bestLineup, CLOSE, edge, total, type Lineup } from "@/lib/league/lineup";
import { lookOf } from "@/lib/league/strength";
import { meanOf, shareOf } from "@/lib/math";
import { whyOut } from "@/lib/player/availability";
import { loanedFrom } from "@/lib/transfers/transfers";
import type { Rated } from "@/lib/types";
import { useLeague, useLive, useMyDuel, usePlayer } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { MarketPending } from "@/components/shared/MarketPending";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon, PlayerName } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { Notice } from "@/components/shared/text";
import { LineupReasons } from "./LineupReasons";

/** ההרכב הכי חזק למחזור הבא, סדר הספסל, ומה מצבי מול היריב הבא */
export function NextLineup() {
  const market = useLeague((s) => s.market);
  const next = useLive((d) => d.next);
  const players = useLive((d) => d.players);
  const me = useMyDuel()?.a;
  if (!market) return <MarketPending loading="מחשב הרכב" failed="ההרכב לא חושב." />;
  const best = me && bestLineup(market.squads[me.entryId] ?? []);
  if (!best || !next) return <p className="empty">אין כרגע מחזור הבא להתכונן אליו, או שהסגל לא מאפשר הרכב חוקי.</p>;

  const now = new Set(effectiveXI(me.slots).map((s) => s.id));
  const chosen = new Set(best.xi.map((p) => p.id));
  const enter = best.xi.filter((p) => !now.has(p.id));
  const leave = [...now].filter((id) => !chosen.has(id) && players[id]?.ownerId === me.entryId);
  const watch = best.xi.filter((p) => players[p.id] && players[p.id]!.status !== "a");

  return (
    <div className="plan">
      <h2>ההרכב המומלץ למחזור {next.gw}</h2>
      {next.deadline && <Notice>ההרכב ננעל ב{fmtWhen(next.deadline)}.</Notice>}
      <LineupPitch lineup={best} gw={next.gw} side="mine" />

      {(enter.length > 0 || leave.length > 0) && (
        <p className="swap">לעומת ההרכב במחזור הנוכחי: להכניס {enter.map((p) => <PlayerName key={p.id} id={p.id} />)} ולהוציא {leave.map((id) => <PlayerName key={id} id={id} />)}</p>
      )}
      {watch.map((p) => <Warning key={p.id} id={p.id} />)}
      <LineupReasons lineup={best} squad={market.squads[me.entryId] ?? []} reasons={market.reasons} />
      {next.opponentEntryId !== null && <Forecast mine={best.xi} squad={market.squads[next.opponentEntryId]} rivalId={next.opponentEntryId} meId={me.entryId} title="מולך במחזור הבא:" />}
      <p className="how">לפי כושר, ממוצע עונתי, דקות, כדורים נייחים, קושי המשחק וכשירות. זה ציון ולא תחזית נקודות. ההרכבים מתפרסמים כ-75 דקות לפני כל משחק, אז כדאי לבדוק לפני הנעילה מי צפוי לפתוח.</p>
    </div>
  );
}

/** הרכב על המגרש עם הספסל, והמשחק של כל שחקן במחזור */
export function LineupPitch({ lineup, gw, side }: { lineup: Lineup; gw: number; side: SideTone }) {
  return (
    <div className="lineup">
      {LINES.map((t) => <div key={t}>{lineup.xi.filter((p) => p.type === t).map((p) => <Spot key={p.id} id={p.id} gw={gw} side={side} />)}</div>)}
      <div className="lineup-bench">
        {lineup.keeper && <Spot id={lineup.keeper.id} gw={gw} side={side} />}
        {lineup.bench.map((p, i) => <Spot key={p.id} id={p.id} gw={gw} side={side} order={i + 1} />)}
      </div>
    </div>
  );
}

function Warning({ id }: { id: number }) {
  const p = usePlayer(id);
  if (!p) return null;
  return <p className="warn"><bdi>{p.name}</bdi>: {whyOut(p)}. כדאי שהראשון בספסל יהיה מישהו שבטוח משחק.</p>;
}

function Spot({ id, gw, side, order }: { id: number; gw: number; side: SideTone; order?: number }) {
  const p = usePlayer(id);
  const games = useLeague((s) => (p ? s.data?.upcoming[p.teamId] : undefined))?.filter((u) => u.gw === gw) ?? [];
  if (!p) return null;
  const parent = loanedFrom(p);
  return (
    <PlayerButton id={id} className="chip" data-side={side}>
      <span className="chip-shirt"><PlayerIcon player={p} /><PosTag type={p.type} id={p.id} short />{order !== undefined && <em>{order}</em>}</span>
      <span className="plate">
        <strong dir="ltr">{p.name}</strong>
        {games.map((u) => {
          const { level, note } = lookOf(p.type, parent, u);
          return <small key={u.opponent} data-level={level}><Crest team={u.opponent} /><bdi>{u.opponent}</bdi> {note}</small>;
        })}
        {!games.length && <small>אין משחק</small>}
      </span>
    </PlayerButton>
  );
}

/** ההרכב הכי חזק שלי מול הכי חזק של היריב הבא, עמדה מול עמדה */
export function Forecast({ mine, squad, rivalId, meId, title }: { mine: Rated[]; squad: Rated[] | undefined; rivalId: number; meId: number; title: string }) {
  const rival = squad && bestLineup(squad)?.xi;
  if (!rival) return null;
  const rows = LINES.map((t) => {
    const of = (list: Rated[]) => meanOf(list.filter((p) => p.type === t), (p) => p.score);
    return { t, a: of(mine), b: of(rival) };
  });
  const share = Math.round(shareOf(total(mine), total(rival)) * 100);
  const gaps = rows.map((r) => ({ ...r, gap: r.a - r.b })).sort((x, y) => y.gap - x.gap);
  return (
    <section className="forecast">
      <h2>{title} <ManagerName entryId={rivalId} /></h2>
      <p>על הנייר {edge(total(mine), total(rival))}. {gaps[0]!.gap > CLOSE && <>היתרון הכי גדול שלך: {POS_NAME[gaps[0]!.t]}. </>}{gaps[3]!.gap < -CLOSE && <>החולשה הכי גדולה: {POS_NAME[gaps[3]!.t]}.</>}</p>
      <div className="forecast-names"><ManagerName entryId={meId} /><ManagerName entryId={rivalId} /></div>
      <div className="forecast-row" data-total><i><b style={{ width: `${share}%` }} /></i></div>
      {rows.map((r) => (
        <div key={r.t} className="forecast-row"><span className="num">{r.a.toFixed(1)}</span><i><b style={{ width: `${shareOf(r.a, r.b) * 100}%` }} /></i><span className="num">{r.b.toFixed(1)}</span><small>{POS_NAME[r.t]}, ממוצע לשחקן</small></div>
      ))}
    </section>
  );
}
