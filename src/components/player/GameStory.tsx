import { STAT_NAME } from "@/lib/format";
import { pointsOf, resultOf, storyOf, type Result } from "@/lib/league/season";
import type { PlayerGame, Pos } from "@/lib/types";
import { TeamName } from "@/components/shared/Crest";
import { Lines } from "@/components/shared/ui";

const RESULT_NAME: Record<Result, string> = { win: "ניצחון", draw: "תיקו", loss: "הפסד" };

/** ניצחון, תיקו או הפסד. short: רק האות. */
export function ResultTag({ g, short }: { g: PlayerGame; short?: boolean }) {
  const r = resultOf(g);
  return r && <b className="result" data-result={r} title={RESULT_NAME[r]}>{short ? RESULT_NAME[r][0] : RESULT_NAME[r]}</b>;
}

/** מה השחקן עשה במשחק אחד: סיכום במילים, וממה הגיעו הנקודות */
export function GameStory({ g, type, heading }: { g: PlayerGame; type: Pos; heading?: boolean }) {
  const lines = pointsOf(g, type);
  return (
    <div className="story">
      {heading && <h4>מחזור {g.gw}, {g.home ? "בבית" : "בחוץ"} מול <TeamName team={g.opponent} /> <bdi dir="ltr">{g.score}</bdi> <ResultTag g={g} /></h4>}
      <p>{storyOf(g, type).join(" ")}</p>
      <Lines label="ממה הגיעו הנקודות" items={lines.map((l) => ({
        key: l.stat, points: l.points, text: <>{STAT_NAME[l.stat]}{l.stat !== "bonus" && l.stat !== "clean_sheets" && <small> {l.value}</small>}</>,
      }))} />
      {g.minutes > 0 && <p className="story-sum">סך הכול <b className="num">{g.points}</b></p>}
    </div>
  );
}
