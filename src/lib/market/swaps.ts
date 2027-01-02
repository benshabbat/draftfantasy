import { bestLineup, total } from "@/lib/league/lineup";
import type { Market, Rated, Recommendation, RoundPicks } from "@/lib/types";

/** השחקן החלש שלי באותה עמדה, אם ההמלצה באמת עדיפה עליו */
function weaker<T extends Rated>(rec: Pick<Rated, "type" | "score">, mine: T[], keep: number[]): number | null {
  const worst = mine.filter((m) => m.type === rec.type && !keep.includes(m.id)).sort((a, b) => a.score - b.score)[0];
  return worst && rec.score > worst.score * 1.15 ? worst.id : null;
}

export const replacementFor = (rec: Recommendation, mine: Market["mine"], keep: number[]) => weaker(rec, mine, keep);

/** מי ששווה לוותר עליו גם לטווח של שלושה משחקים, ולא רק בשבוע אחד */
const expendable = (m: RoundPicks["mine"][number], rec: RoundPicks["free"][number]) => m.overall <= rec.overall * 1.1;

/** את מי להוציא בשביל מחזור אחד */
export const roundReplacement = (rec: RoundPicks["free"][number], mine: RoundPicks["mine"], keep: number[]) =>
  weaker(rec, mine.filter((m) => expendable(m, rec)), keep);

export interface Swap { rec: RoundPicks["free"][number]; out: number; /** בכמה ההרכב הכי חזק שלי עולה */ gain: number }

const MIN_GAIN = 0.3;
/** החילוף נשאר גם אחרי המחזור. כשהחיזוק דומה, עדיף מי שמשתלם גם בהמשך. */
const LATER = 0.25;
/** החילופים שהכי מחזקים את ההרכב שלי במחזור אחד, אחד אחרי השני. מי שרק ישב על הספסל, או שעלול לעזוב את הליגה, לא נחשב. */
export function roundSwaps(r: RoundPicks, keep: number[], limit = 3): { swaps: Swap[]; squad: Rated[] } {
  let squad: RoundPicks["mine"] = r.mine;
  const swaps: Swap[] = [];
  const strength = (list: Rated[]) => { const l = bestLineup(list); return l ? total(l.xi) : 0; };
  while (swaps.length < limit) {
    const now = strength(squad);
    const best = r.free.filter((f) => !f.leaving && !squad.some((m) => m.id === f.id)).flatMap((rec) =>
      squad.filter((m) => m.type === rec.type && !keep.includes(m.id) && expendable(m, rec) && !swaps.some((s) => s.rec.id === m.id))
        .map((m) => { const after = [...squad.filter((x) => x !== m), rec]; const gain = strength(after) - now; return { rec, out: m, after, gain, value: gain + LATER * (rec.overall - m.overall) }; }))
      .filter((x) => x.gain >= MIN_GAIN).sort((a, b) => b.value - a.value)[0];
    if (!best) break;
    swaps.push({ rec: best.rec, out: best.out.id, gain: best.gain });
    squad = best.after;
  }
  return { swaps, squad };
}

export interface HotPick {
  rec: Recommendation;
  out: number;
  /** בכמה הציון שלו גבוה ממי שיוצא */
  gain: number;
  /** מנג'רים שלפניי בתור וגם צריכים את העמדה הזאת */
  ahead: number[];
}

/** ההחלפות הכי משתלמות עכשיו, כל אחת במקום שחקן אחר שלי. מי שנעול עד הסבב הבא, או עלול לעזוב את הליגה, לא נכנס. */
export function hotPicks(m: Market, me: number, keep: number[], limit = 3): HotPick[] {
  const before = m.race.slice(0, Math.max(0, m.race.findIndex((r) => r.entryId === me)));
  const all = m.recommended.filter((r) => !r.later && !r.leaving).flatMap((rec) => {
    const out = replacementFor(rec, m.mine, keep);
    if (out === null) return [];
    const current = m.mine.find((x) => x.id === out)!.score;
    return [{ rec, out, gain: rec.score - current, ahead: before.filter((r) => r.needs.includes(rec.type)).map((r) => r.entryId) }];
  }).sort((a, b) => b.gain - a.gain);
  const used = new Set<number>();
  return all.filter((h) => !used.has(h.out) && used.add(h.out)).slice(0, limit);
}
