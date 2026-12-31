import { hasLeft } from "@/lib/league/raw";
import { sumOf } from "@/lib/math";
import type { Duty, DutyKind, RawBundle, SetPieceTeam } from "@/lib/types";
import { canPlay } from "./availability";

export const DUTIES: DutyKind[] = ["penalties", "corners", "freeKicks"];
export const DUTY_NAME: Record<DutyKind, string> = { penalties: "פנדלים", corners: "קרנות", freeKicks: "בעיטות חופשיות" };

/** תור הבועטים של כל קבוצה, ומי בפועל בועט עכשיו: הראשון בתור שלא פצוע או מושעה. */
export function setPieceTeams(raw: RawBundle): (SetPieceTeam & { acting: Record<DutyKind, number | null> })[] {
  const orders = raw.setPieces ?? {};
  return raw.bootstrap.teams.map((t) => {
    const squad = raw.bootstrap.elements.filter((e) => e.team === t.id && !hasLeft(e) && orders[e.id]);
    const queue = (kind: DutyKind) =>
      squad.filter((e) => orders[e.id]![kind]).sort((a, b) => orders[a.id]![kind]! - orders[b.id]![kind]!);
    const [penalties, corners, freeKicks] = [queue("penalties"), queue("corners"), queue("freeKicks")];
    const acting = (q: typeof squad) => q.find((e) => canPlay(e.status))?.id ?? null;
    return {
      teamId: t.id, team: t.short_name, name: t.name,
      penalties: penalties.map((e) => e.id), corners: corners.map((e) => e.id), freeKicks: freeKicks.map((e) => e.id),
      acting: { penalties: acting(penalties), corners: acting(corners), freeKicks: acting(freeKicks) },
    };
  });
}

/** לכל שחקן: באילו מצבים נייחים הוא בתור, באיזה מקום, והאם הוא הבועט בפועל */
export function dutiesByPlayer(raw: RawBundle): Map<number, Duty[]> {
  const out = new Map<number, Duty[]>();
  for (const t of setPieceTeams(raw)) {
    for (const kind of DUTIES) {
      t[kind].forEach((id, i) => out.set(id, [...(out.get(id) ?? []), { kind, order: i + 1, acting: t.acting[kind] === id }]));
    }
  }
  return out;
}

const WORTH: Record<DutyKind, number> = { penalties: 0.5, corners: 0.25, freeKicks: 0.2 };

/** בועט עכשיו, או השני בתור. מי שאחריהם כמעט לא מגיע לבעוט. */
export const isTaker = (d: Duty) => d.acting || d.order <= 2;
export const dutyText = (d: Duty) => (!d.acting ? `מקום ${d.order} בתור` : d.order === 1 ? "הבועט הראשון" : "בועט כרגע, במקום פצוע או מושעה");
/** תוספת לציון השוק. הבועט בפועל מקבל הכול, הבא אחריו מעט. */
export const dutyValue = (duties: Duty[]) => sumOf(duties, (d) => WORTH[d.kind] * (d.acting ? 1 : isTaker(d) ? 0.35 : 0));
