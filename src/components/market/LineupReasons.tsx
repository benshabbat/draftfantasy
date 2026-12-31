"use client";

import { choices, CLOSE, runnerUp, shapeOf, type Choice, type Lineup } from "@/lib/league/lineup";
import type { Rated, Reason } from "@/lib/types";
import { usePlayer } from "@/stores/league-provider";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon, PlayerTitle } from "@/components/shared/PlayerIcon";
import { Joined } from "@/components/shared/text";
import { Panel } from "@/components/shared/ui";

/** למה המערך הזה, ולמה כל שחקן פותח או יושב */
export function LineupReasons({ lineup, squad, reasons }: { lineup: Lineup; squad: Rated[]; reasons: Record<number, Reason[]> }) {
  const why = choices(lineup);
  const second = runnerUp(squad);
  const row = (p: Rated, starts: boolean, order?: number) => <Row key={p.id} p={p} starts={starts} order={order} choice={why.get(p.id)!} reasons={reasons[p.id] ?? []} />;
  return (
    <Panel className="why" title="למה ההרכב הזה">
      <p>
        {shapeOf(lineup.xi)} הוא המערך עם הציון הכולל הכי גבוה.{" "}
        {second && <>{second.gap < CLOSE ? "כמעט באותה רמה" : "אחריו"}: {second.shape}, עם <Names list={second.enter} /> במקום <Names list={second.leave} />{second.gap >= CLOSE && `, פחות ב-${second.gap.toFixed(1)}`}.</>}
      </p>
      <h3>פותחים</h3>
      <ul className="lined">{lineup.xi.map((p) => row(p, true))}</ul>
      <h3>ספסל, לפי סדר הכניסה</h3>
      <ul className="lined">{lineup.bench.map((p, i) => row(p, false, i + 1))}{lineup.keeper && row(lineup.keeper, false)}</ul>
    </Panel>
  );
}

function Row({ p: rated, starts, order, choice, reasons }: { p: Rated; starts: boolean; order?: number; choice: Choice; reasons: Reason[] }) {
  const p = usePlayer(rated.id);
  if (!p) return null;
  const close = choice.other !== null && choice.gap < CLOSE;
  return (
    <li>
      <PlayerButton id={p.id}>
        <PlayerIcon player={p} />
        <PlayerTitle player={p}>{verdict(rated, starts, choice, close)}</PlayerTitle>
        <b className="num" aria-label={`ציון ${rated.score.toFixed(1)}`}>{rated.score.toFixed(1)}</b>
      </PlayerButton>
      <span className="tags">
        {order !== undefined && <i data-plain>{order} בספסל</i>}
        {close && <i data-plain>צמוד</i>}
        {reasons.map((r) => <i key={r.text} data-plain={r.tone === "plain" || undefined} data-con={r.tone === "con" || undefined}>{r.text}</i>)}
      </span>
    </li>
  );
}

function verdict(p: Rated, starts: boolean, { other }: Choice, close: boolean) {
  if (!other) return starts ? "אין בסגל מי שיכול להחליף אותו" : "אין לו מקום במערך חוקי";
  const versus = <><Name id={other.id} /> ({p.score.toFixed(1)} מול {other.score.toFixed(1)})</>;
  if (close) return <>כמעט שווה ל-{versus}, כדאי לבדוק לפני הנעילה</>;
  return starts ? <>עדיף על {versus}</> : <>פחות מ-{versus}</>;
}

const Name = ({ id }: { id: number }) => <bdi>{usePlayer(id)?.name}</bdi>;
const Names = ({ list }: { list: Rated[] }) => <Joined sep=" ו-" list={list.map((p) => <Name key={p.id} id={p.id} />)} />;
