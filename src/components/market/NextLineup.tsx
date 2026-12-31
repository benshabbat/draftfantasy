"use client";

import { fmtDay, fmtTime, POS_NAME, STATUS_NAME } from "@/lib/format";
import { effectiveXI } from "@/lib/league/autosub";
import { bestLineup, edge, total, type Lineup } from "@/lib/league/lineup";
import { easeLevel } from "@/lib/league/strength";
import { readAvailability } from "@/lib/player/availability";
import { loanedFrom } from "@/lib/transfers/transfers";
import type { Pos, Rated } from "@/lib/types";
import { useLeague, useLive, useMyDuel, usePlayer } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { MarketPending } from "@/components/shared/MarketPending";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerIcon, PlayerName } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { LineupReasons } from "./LineupReasons";

const LINES: Pos[] = [1, 2, 3, 4];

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
      {next.deadline && <p className="notice"><Icon name="clock" />ההרכב ננעל ב{fmtDay(next.deadline)}, {fmtTime(next.deadline)}.</p>}
      <LineupPitch lineup={best} gw={next.gw} side="mine" />

      {(enter.length > 0 || leave.length > 0) && (
        <p className="swap">לעומת ההרכב במחזור הנוכחי: להכניס {enter.map((p) => <Name key={p.id} id={p.id} />)} ולהוציא {leave.map((id) => <Name key={id} id={id} />)}</p>
      )}
      {watch.map((p) => <Warning key={p.id} id={p.id} />)}
      <LineupReasons lineup={best} squad={market.squads[me.entryId] ?? []} reasons={market.reasons} />
      {next.opponentEntryId !== null && <Forecast mine={best.xi} squad={market.squads[next.opponentEntryId]} rivalId={next.opponentEntryId} meId={me.entryId} title="מולך במחזור הבא:" />}
      <p className="how">לפי כושר, ממוצע עונתי, דקות, כדורים נייחים, קושי המשחק וכשירות. זה ציון ולא תחזית נקודות. ההרכבים מתפרסמים כ-75 דקות לפני כל משחק, אז כדאי לבדוק לפני הנעילה מי צפוי לפתוח.</p>
    </div>
  );
}

type PitchSide = "mine" | "rival";
/** הרכב על המגרש עם הספסל, והמשחק של כל שחקן במחזור */
export function LineupPitch({ lineup, gw, side }: { lineup: Lineup; gw: number; side: PitchSide }) {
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

function Name({ id }: { id: number }) {
  const p = usePlayer(id);
  return p ? <PlayerName id={id} name={p.name} /> : null;
}

function Warning({ id }: { id: number }) {
  const p = usePlayer(id);
  if (!p) return null;
  return <p className="warn"><bdi>{p.name}</bdi>: {readAvailability(p.news).text || STATUS_NAME[p.status]}. כדאי שהראשון בספסל יהיה מישהו שבטוח משחק.</p>;
}

function Spot({ id, gw, side, order }: { id: number; gw: number; side: PitchSide; order?: number }) {
  const p = usePlayer(id);
  const games = useLeague((s) => (p ? s.data?.upcoming[p.teamId] : undefined))?.filter((u) => u.gw === gw) ?? [];
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  const parent = loanedFrom(p);
  return (
    <button className="chip" data-side={side} onClick={() => openPlayer(id)}>
      <span className="chip-shirt"><PlayerIcon player={p} /><PosTag type={p.type} id={p.id} short />{order !== undefined && <em>{order}</em>}</span>
      <span className="plate">
        <strong dir="ltr">{p.name}</strong>
        {games.map((u) => (
          <small key={u.opponent} data-level={u.opponent === parent ? "barred" : easeLevel(p.type <= 2 ? u.easeDef : u.easeAtk)}>
            <Crest team={u.opponent} /><bdi>{u.opponent}</bdi> {u.opponent === parent ? "לא משחק" : u.home ? "בית" : "חוץ"}
          </small>
        ))}
        {!games.length && <small>אין משחק</small>}
      </span>
    </button>
  );
}

/** ההרכב הכי חזק שלי מול הכי חזק של היריב הבא, עמדה מול עמדה */
export function Forecast({ mine, squad, rivalId, meId, title }: { mine: Rated[]; squad: Rated[] | undefined; rivalId: number; meId: number; title: string }) {
  const rival = squad && bestLineup(squad)?.xi;
  if (!rival) return null;
  const rows = LINES.map((t) => {
    const of = (list: Rated[]) => { const line = list.filter((p) => p.type === t); return line.length ? total(line) / line.length : 0; };
    return { t, a: of(mine), b: of(rival) };
  });
  const share = Math.round((total(mine) / Math.max(1e-9, total(mine) + total(rival))) * 100);
  const gaps = rows.map((r) => ({ ...r, gap: r.a - r.b })).sort((x, y) => y.gap - x.gap);
  return (
    <section className="forecast">
      <h2>{title} <ManagerName entryId={rivalId} /></h2>
      <p>על הנייר {edge(total(mine), total(rival))}. {gaps[0]!.gap > 0.3 && <>היתרון הכי גדול שלך: {POS_NAME[gaps[0]!.t]}. </>}{gaps[3]!.gap < -0.3 && <>החולשה הכי גדולה: {POS_NAME[gaps[3]!.t]}.</>}</p>
      <div className="forecast-names"><ManagerName entryId={meId} /><ManagerName entryId={rivalId} /></div>
      <div className="forecast-row" data-total><i><b style={{ width: `${share}%` }} /></i></div>
      {rows.map((r) => (
        <div key={r.t} className="forecast-row"><span className="num">{r.a.toFixed(1)}</span><i><b style={{ width: `${(r.a / Math.max(1e-9, r.a + r.b)) * 100}%` }} /></i><span className="num">{r.b.toFixed(1)}</span><small>{POS_NAME[r.t]}, ממוצע לשחקן</small></div>
      ))}
    </section>
  );
}
