import type { Phase, Pos, RawPicks, Slot } from "./types";

export interface SubInfo {
  type: Pos;
  minutes: number;
  phase: Phase;
  points: number;
}

const MIN: Record<Pos, number> = { 1: 1, 2: 3, 3: 2, 4: 1 };

function validShape(types: Pos[]): boolean {
  return ([1, 2, 3, 4] as Pos[]).every((t) => types.filter((x) => x === t).length >= MIN[t]) &&
    types.filter((t) => t === 1).length === 1;
}

/** שחקן שכבר בטוח שלא שיחק: הקבוצה שלו סיימה (או לא משחקת במחזור) והוא על אפס דקות. */
const missed = (p: SubInfo) => p.minutes === 0 && (p.phase === "done" || p.phase === "none");

/**
 * חישוב חילופים אוטומטיים לפי כללי FPL Draft:
 * מחליפים רק מי שלא שיחק אפילו דקה, לפי סדר הספסל, בלי לשבור מערך חוקי
 * (לפחות 3 מגנים, 2 קשרים וחלוץ אחד), ושוער רק בשוער.
 */
export function projectSubs(raw: RawPicks, info: (id: number) => SubInfo): Slot[] {
  const picks = [...raw.picks].sort((a, b) => a.position - b.position);
  const slots: Slot[] = picks.map((p) => ({
    id: p.element,
    starter: p.position <= 11,
    bench: p.position > 11 ? p.position - 11 : null,
    sub: null,
    pending: false,
  }));

  // אחרי סוף המחזור המשחק עצמו מפרסם את החילופים, ואז אין מה לנחש.
  if (raw.subs?.length) {
    for (const s of raw.subs) {
      const inn = slots.find((x) => x.id === s.element_in);
      const out = slots.find((x) => x.id === s.element_out);
      if (inn && out && !inn.starter && out.starter) {
        inn.sub = "in";
        out.sub = "out";
      }
    }
    return slots;
  }

  const inXI = () => slots.filter((s) => (s.starter && s.sub !== "out") || s.sub === "in");

  for (const out of slots.filter((s) => s.starter && missed(info(s.id)))) {
    const outType = info(out.id).type;
    for (const cand of slots.filter((s) => !s.starter && s.sub === null)) {
      const c = info(cand.id);
      if (missed(c)) continue;
      if ((outType === 1) !== (c.type === 1)) continue;
      const shape = inXI().filter((s) => s.id !== out.id).map((s) => info(s.id).type);
      if (!validShape([...shape, c.type])) continue;
      cand.sub = "in";
      out.sub = "out";
      cand.pending = out.pending = c.minutes === 0;
      break;
    }
  }
  return slots;
}

export function effectiveXI(slots: Slot[]): Slot[] {
  return slots.filter((s) => (s.starter && s.sub !== "out") || s.sub === "in");
}
