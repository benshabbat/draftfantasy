import { LINES } from "@/lib/format";
import type { Phase, Pos, RawPicks, Slot } from "@/lib/types";

export interface SubInfo {
  type: Pos;
  minutes: number;
  phase: Phase;
  points: number;
}

const MIN: Record<Pos, number> = { 1: 1, 2: 3, 3: 2, 4: 1 };

/** לפחות 3 מגנים, 2 קשרים וחלוץ, ושוער אחד בדיוק */
export function validShape(types: Pos[]): boolean {
  return LINES.every((t) => types.filter((x) => x === t).length >= MIN[t]) &&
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
    swap: null,
  }));

  // אחרי סוף המחזור המשחק עצמו מפרסם את החילופים, ואז אין מה לנחש.
  if (raw.subs?.length) {
    for (const s of raw.subs) {
      const inn = slots.find((x) => x.id === s.element_in);
      const out = slots.find((x) => x.id === s.element_out);
      if (inn && out && !inn.starter && out.starter) {
        link(inn, out);
      }
    }
    return slots;
  }

  for (const out of slots.filter((s) => s.starter && missed(info(s.id)))) {
    const cand = firstFit(out, slots, info);
    if (!cand) continue;
    link(cand, out);
    cand.pending = out.pending = info(cand.id).minutes === 0;
  }
  return slots;
}

function link(inn: Slot, out: Slot) {
  inn.sub = "in";
  out.sub = "out";
  inn.swap = out.id;
  out.swap = inn.id;
}

/** הראשון בספסל שמותר לו להיכנס במקום השחקן הזה */
function firstFit(out: Slot, slots: Slot[], info: (id: number) => SubInfo): Slot | undefined {
  const outType = info(out.id).type;
  const rest = effectiveXI(slots).filter((s) => s.id !== out.id).map((s) => info(s.id).type);
  return slots.find((s) => {
    if (s.starter || s.sub !== null) return false;
    const c = info(s.id);
    return !missed(c) && (outType === 1) === (c.type === 1) && validShape([...rest, c.type]);
  });
}

export function effectiveXI(slots: Slot[]): Slot[] {
  return slots.filter((s) => (s.starter && s.sub !== "out") || s.sub === "in");
}

/** המקום בתור לעלות, לשחקני השדה שבספסל. השוער לא בתור. */
export const benchOrder = (slots: Slot[], typeOf: (id: number) => Pos | undefined): Map<number, number> =>
  new Map(slots.filter((s) => !s.starter && typeOf(s.id) !== 1).map((s, i) => [s.id, i + 1]));

export interface BenchRow {
  slot: Slot;
  /** מקום בתור של שחקני השדה. null לשוער. */
  order: number | null;
  state:
    | { kind: "in"; for: number; pending: boolean }
    /** הקבוצה שלו סיימה והוא לא שיחק, אז מדלגים עליו */
    | { kind: "skipped" }
    /** ייכנס אם אחד מאלה לא ישחק. all: כל שחקן שדה שעוד לא שיחק. */
    | { kind: "covers"; ids: number[]; all: boolean }
    /** מישהו לפניו בתור לכל מי שעוד לא שיחק */
    | { kind: "waits" }
    /** כל מי שהוא יכול להחליף כבר שיחק */
    | { kind: "idle" };
}

/** הספסל לפי סדר העלייה, ומי כל אחד יחליף אם שחקן אחד לא ישחק */
export function benchPlan(slots: Slot[], info: (id: number) => SubInfo): BenchRow[] {
  const open = slots.filter((s) => s.starter && s.sub === null && info(s.id).minutes === 0);
  const fits = open.map((s) => ({ id: s.id, by: firstFit(s, slots, info)?.id }));
  const order = benchOrder(slots, (id) => info(id).type);
  return slots.filter((s) => !s.starter).map((slot): BenchRow => {
    const keeper = info(slot.id).type === 1;
    const row = { slot, order: order.get(slot.id) ?? null };
    if (slot.sub === "in") return { ...row, state: { kind: "in", for: slot.swap!, pending: slot.pending } };
    if (missed(info(slot.id))) return { ...row, state: { kind: "skipped" } };
    const relevant = open.filter((s) => (info(s.id).type === 1) === keeper);
    if (!relevant.length) return { ...row, state: { kind: "idle" } };
    const ids = fits.filter((f) => f.by === slot.id).map((f) => f.id);
    return { ...row, state: ids.length ? { kind: "covers", ids, all: !keeper && ids.length === relevant.length } : { kind: "waits" } };
  });
}
