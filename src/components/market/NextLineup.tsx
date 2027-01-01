"use client";

import { fmtWhen, LINES, POS_NAME } from "@/lib/format";
import { effectiveXI } from "@/lib/league/autosub";
import type { SideTone } from "@/lib/league/duel";
import { bestLineup, CLOSE, edge, total, type Lineup } from "@/lib/league/lineup";
import { lookOf } from "@/lib/league/strength";
import { meanOf, shareOf } from "@/lib/math";
import { standing } from "@/lib/market/reasons";
import { loanedFrom } from "@/lib/transfers/transfers";
import type { Rated } from "@/lib/types";
import { useLeague, useLive, useMyDuel, usePlayer } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { MarketPending } from "@/components/shared/MarketPending";
import { ManagerName } from "@/components/shared/Owner";
import { BenchPlace, Chip } from "@/components/shared/PlayerChip";
import { PlayerIcon, PlayerName } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { Joined, Notice } from "@/components/shared/text";
import { Panel } from "@/components/shared/ui";
import { LineupReasons } from "./LineupReasons";

/** ההרכב למחזור הבא לפי החדשות והסטטיסטיקה, סדר הספסל, למה, ומה מצבי מול היריב הבא */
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
  const unsure = best.xi.filter((p) => standing(market.cases[p.id]!.start).id !== "yes");

  return (
    <div className="plan">
      <h2>ההרכב המומלץ למחזור {next.gw}</h2>
      {next.deadline && <Notice>ההרכב ננעל ב{fmtWhen(next.deadline)}.</Notice>}
      <LineupPitch lineup={best} gw={next.gw} side="mine" />

      {(enter.length > 0 || leave.length > 0) && (
        <p className="swap">לעומת ההרכב במחזור הנוכחי: להכניס {enter.map((p) => <PlayerName key={p.id} id={p.id} />)} ולהוציא {leave.map((id) => <PlayerName key={id} id={id} />)}</p>
      )}
      {unsure.length > 0 && <p className="warn">לא בטוח {unsure.length > 1 ? "שיפתחו" : "שיפתח"}: <Joined list={unsure.map((p) => <bdi key={p.id}>{players[p.id]?.name}</bdi>)} />. מי שלא ישחק בכלל יוחלף לבד בראשון בספסל שמתאים למערך.</p>}
      <LineupReasons lineup={best} squad={market.squads[me.entryId] ?? []} cases={market.cases} newsAt={market.newsAt} />
      {next.opponentEntryId !== null && <Forecast mine={best.xi} squad={market.squads[next.opponentEntryId]} rivalId={next.opponentEntryId} meId={me.entryId} title="מולך במחזור הבא:" />}
      <p className="how">לכל שחקן: הסיכוי שיפתח, ומה צפוי ממנו אם יפתח לפי המצבים, השערים הנקיים, ההצלות, פעולות ההגנה והבונוס העונה, מול היריבה הזאת. xG הוא כמה שערים שווים המצבים, ו״למשחק״ זה ל-90 דקות. ההרכבים מתפרסמים כ-75 דקות לפני כל משחק, ורובם אחרי הנעילה.</p>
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

function Spot({ id, gw, side, order = 0 }: { id: number; gw: number; side: SideTone; order?: number }) {
  const p = usePlayer(id);
  const games = useLeague((s) => (p ? s.data?.upcoming[p.teamId] : undefined))?.filter((u) => u.gw === gw) ?? [];
  const start = useLeague((s) => s.market?.cases[id]?.start);
  if (!p) return null;
  const parent = loanedFrom(p);
  const place = start === undefined ? null : standing(start);
  return (
    <Chip id={id} name={p.name} data-side={side} on={<><PlayerIcon player={p} /><PosTag type={p.type} id={p.id} short /><BenchPlace n={order} /></>}>
      {games.map((u) => {
        const { level, note } = lookOf(p.type, parent, u);
        return <small key={u.opponent} data-level={level}><Crest team={u.opponent} /><bdi>{u.opponent}</bdi> {note}</small>;
      })}
      {!games.length && <small>אין משחק</small>}
      {place && place.id !== "yes" && <small data-start={place.id}>{place.label}</small>}
    </Chip>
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
    <Panel className="forecast" title={<>{title} <ManagerName entryId={rivalId} /></>}>
      <p>על הנייר {edge(total(mine), total(rival))}. {gaps[0]!.gap > CLOSE && <>היתרון הכי גדול שלך: {POS_NAME[gaps[0]!.t]}. </>}{gaps[3]!.gap < -CLOSE && <>החולשה הכי גדולה: {POS_NAME[gaps[3]!.t]}.</>}</p>
      <div className="forecast-names"><ManagerName entryId={meId} /><ManagerName entryId={rivalId} /></div>
      <div className="forecast-row" data-total><i><b style={{ width: `${share}%` }} /></i></div>
      {rows.map((r) => (
        <div key={r.t} className="forecast-row"><span className="num">{r.a.toFixed(1)}</span><i><b style={{ width: `${shareOf(r.a, r.b) * 100}%` }} /></i><span className="num">{r.b.toFixed(1)}</span><small>{POS_NAME[r.t]}, נק&apos; צפויות לשחקן</small></div>
      ))}
    </Panel>
  );
}
