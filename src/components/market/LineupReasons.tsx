"use client";

import { choices, CLOSE, runnerUp, shapeOf, type Choice, type Lineup } from "@/lib/league/lineup";
import { betterAt, standing } from "@/lib/market/reasons";
import type { Case, Market, Rated } from "@/lib/types";
import { usePlayer } from "@/stores/league-provider";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon, PlayerTitle } from "@/components/shared/PlayerIcon";
import { Ago, Fact, Joined, Sources } from "@/components/shared/text";
import { Panel } from "@/components/shared/ui";

/** למה המערך הזה, ולמה כל שחקן פותח או יושב: מה פורסם עליו, ומה אומרים המספרים */
export function LineupReasons({ lineup, squad, cases, newsAt }: { lineup: Lineup; squad: Rated[] } & Pick<Market, "cases" | "newsAt">) {
  const why = choices(lineup);
  const second = runnerUp(squad);
  const row = (p: Rated, starts: boolean) => <Row key={p.id} id={p.id} own={cases[p.id]!}><Verdict id={p.id} starts={starts} choice={why.get(p.id)!} cases={cases} /></Row>;
  return (
    <Panel className="why" title="למה ההרכב הזה">
      <p>קודם החדשות: מי כשיר ומי צפוי לפתוח. אחר כך המספרים שלו ושל היריבה. {newsAt ? <>ההרכבים הצפויים נבדקו <Ago at={newsAt} />.</> : "עוד לא נאספו הרכבים צפויים למחזור הזה, אז בינתיים קובע מי שפתח במשחקים האחרונים."}</p>
      {second && <p>{second.gap < CLOSE ? "כמעט שווה לו" : "האפשרות הבאה"}: {second.shape}, עם <Names list={second.enter} /> במקום <Names list={second.leave} />.</p>}
      <h3>פותחים ב-{shapeOf(lineup.xi)}</h3>
      <ul className="lined">{lineup.xi.map((p) => row(p, true))}</ul>
      <h3>ספסל, לפי סדר הכניסה</h3>
      <ul className="lined">{lineup.bench.map((p) => row(p, false))}{lineup.keeper && row(lineup.keeper, false)}</ul>
    </Panel>
  );
}

function Row({ id, own, children }: { id: number; own: Case; children: React.ReactNode }) {
  const p = usePlayer(id);
  if (!p) return null;
  const { id: start, label } = standing(own.start);
  return (
    <li>
      <PlayerButton id={id}>
        <PlayerIcon player={p} />
        <PlayerTitle player={p}>{children}</PlayerTitle>
        <b className="tag" data-start={start}>{label}</b>
      </PlayerButton>
      <dl>
        <Fact label="חדשות">
          {own.news.map((n) => <p key={n.text} data-con={n.tone === "con" || undefined}>{n.text}{n.sources?.length ? <small> (<Sources list={n.sources} />)</small> : null}</p>)}
          {!own.news.length && <p>כשיר, ואין עליו דיווח</p>}
        </Fact>
        <Fact label="מספרים" className="tags">{own.numbers.map((r) => <i key={r.text} data-plain={r.tone === "plain" || undefined} data-con={r.tone === "con" || undefined}>{r.text}</i>)}</Fact>
      </dl>
    </li>
  );
}

/** במה הוא עדיף על מי שהיה משחק במקומו, ואם הוא בספסל, במה הפותח עדיף עליו */
function Verdict({ id, starts, choice: { other, gap }, cases }: { id: number; starts: boolean; choice: Choice; cases: Market["cases"] }) {
  if (!other) return starts ? "אין בסגל מי שיכול להחליף אותו" : "אין לו מקום במערך חוקי";
  const name = <Name id={other.id} />;
  const his = betterAt(cases[id]!, cases[other.id]!).join(" ו"), theirs = betterAt(cases[other.id]!, cases[id]!).join(" ו");
  if (gap < CLOSE) return <>צמוד ל-{name}{(his || theirs) && ": "}<Joined list={[his && `לו ${his}`, theirs && <>ל-{name} {theirs}</>].filter(Boolean)} /></>;
  return starts ? <>לפני {name}{his && `: ${his}`}</> : <>{name} לפניו{theirs && `: ${theirs}`}</>;
}

const Name = ({ id }: { id: number }) => <bdi>{usePlayer(id)?.name}</bdi>;
const Names = ({ list }: { list: Rated[] }) => <Joined sep=" ו-" list={list.map((p) => <Name key={p.id} id={p.id} />)} />;
