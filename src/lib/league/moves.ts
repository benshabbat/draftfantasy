import type { Claim, ClaimResult, MoveRound, RawBundle, RawTransaction } from "@/lib/types";

export const MOVE_NAME = { waiver: "waiver", free: "שחקן פנוי" } as const;

/** כמה מחזורים אחרונים שולחים לדפדפן */
const MAX_ROUNDS = 5;

/** מה FPL עונה על בקשה. כל קוד אחר מוצג בלי סיבה. */
const RESULTS: Record<string, ClaimResult> = { a: "done", di: "taken", do: "spare" };

/** מתי החילוף קרה. בקשת waiver נשלחת מראש ומתבצעת רק כשהסבב רץ, אז השעה שלה היא שעת הסבב. */
export function movedAt(raw: Pick<RawBundle, "bootstrap">): (t: RawTransaction) => string {
  const runs = new Map(raw.bootstrap.events.data.map((e) => [e.id, e.waivers_time]));
  return (t) => {
    const run = t.kind === "w" ? runs.get(t.event) : undefined;
    return run && Date.parse(run) > Date.parse(t.added) ? run : t.added;
  };
}

/** כל הבקשות והחילופים לפי מחזור, המאוחר ראשון. המחזור הנוכחי והבא מופיעים גם כשעוד לא קרה בהם כלום. */
export function buildRounds(raw: RawBundle): MoveRound[] {
  const at = movedAt(raw);
  const { current_event, next_event } = raw.game;
  const gws = new Set([...raw.transactions.map((t) => t.event), current_event, next_event].filter((n) => n !== null));

  return [...gws].sort((a, b) => b - a).slice(0, MAX_ROUNDS).map((gw) => {
    const event = raw.bootstrap.events.data.find((e) => e.id === gw);
    // קודם הסבב, לפי הסדר שבו FPL עבר על הבקשות, ואחריו השחקנים הפנויים לפי הזמן
    const list = raw.transactions.filter((t) => t.event === gw)
      .sort((a, b) => Number(a.kind !== "w") - Number(b.kind !== "w") || (a.index ?? 0) - (b.index ?? 0) || a.id - b.id);
    const holder = new Map<number, number>();
    const claims = list.map((t): Claim => {
      const result = RESULTS[t.result] ?? "other";
      if (result === "done") holder.set(t.element_in, t.entry);
      return {
        id: t.id, entryId: t.entry, kind: t.kind === "w" ? "waiver" : "free", inId: t.element_in, outId: t.element_out,
        at: at(t), result, takenBy: result === "taken" ? holder.get(t.element_in) ?? null : null,
      };
    });
    return { gw, waivers: event?.waivers_time ?? null, claims };
  });
}

/** סבב שכבר היה, או מחזור שכבר קרה בו משהו */
export const hasRun = (r: MoveRound, now: string) => r.claims.length > 0 || (r.waivers !== null && Date.parse(r.waivers) <= Date.parse(now));

/** מספר החילוף האחרון שפורסם. המספרים עולים, אז לפיו יודעים מה עוד לא ראיתי. */
export const lastMove = (rounds: MoveRound[]) => Math.max(0, ...rounds.flatMap((r) => r.claims.map((c) => c.id)));

/** כמה חילופים בוצעו מאז הביקור האחרון */
export const newMoves = (rounds: MoveRound[], seen: number | null) =>
  seen === null ? 0 : rounds.flatMap((r) => r.claims).filter((c) => c.result === "done" && c.id > seen).length;
