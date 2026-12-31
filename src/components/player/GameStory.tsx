import { statName, venueAt } from "@/lib/format";
import { pointsOf, resultOf, storyOf, type Result } from "@/lib/league/season";
import type { PlayerGame, PointsLine, Pos } from "@/lib/types";
import { TeamName } from "@/components/shared/Crest";
import { Lines } from "@/components/shared/text";

const RESULT_NAME: Record<Result, string> = { win: "ניצחון", draw: "תיקו", loss: "הפסד" };

/** ניצחון, תיקו או הפסד. short: רק האות. */
export function ResultTag({ g, short }: { g: PlayerGame; short?: boolean }) {
  const r = resultOf(g);
  return r && <b className="result" data-result={r} title={RESULT_NAME[r]}>{short ? RESULT_NAME[r][0] : RESULT_NAME[r]}</b>;
}

/** ממה הגיעו הנקודות. live: הבונוס עוד יכול להשתנות. */
export const PointLines = ({ label, list, live }: { label: string; list: PointsLine[]; live?: boolean }) => (
  <Lines label={label} items={list.map((l) => ({
    key: l.stat, points: l.points,
    text: <>{live && l.stat === "bonus" ? "בונוס זמני" : statName(l.stat)}{l.stat !== "bonus" && l.stat !== "clean_sheets" && <small> {l.value}</small>}</>,
  }))} />
);

/** מה השחקן עשה במשחק אחד: סיכום במילים, וממה הגיעו הנקודות */
export function GameStory({ g, type, heading }: { g: PlayerGame; type: Pos; heading?: boolean }) {
  return (
    <div className="story">
      {heading && <h4>מחזור {g.gw}, {venueAt(g.home)} מול <TeamName team={g.opponent} /> <bdi dir="ltr">{g.score}</bdi> <ResultTag g={g} /></h4>}
      <p>{storyOf(g, type).join(" ")}</p>
      <PointLines label="ממה הגיעו הנקודות" list={pointsOf(g, type)} />
      {g.minutes > 0 && <p className="story-sum">סך הכול <b className="num">{g.points}</b></p>}
    </div>
  );
}
