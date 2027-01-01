import { LINES } from "@/lib/format";
import { canPlay, isInjury, readAvailability } from "@/lib/player/availability";
import { DAY, newestFirst } from "@/lib/time";
import { inWindow } from "@/lib/transfers/january";
import type { LiveTransfer, Pos, RaceRow, RawBundle, RawElement, Update } from "@/lib/types";
import { movedAt } from "./moves";
import { hasLeft } from "./raw";

/** חילופים וחזרות לכשירות ישנים מזה כבר לא חדשות */
const RECENT = 7 * DAY;
const MAX = 80;
type Owners = Map<number, number | null>;

/** פציעות, מושעים, מעברים וחילופים, על כל מי שבליגה. קודם מי שלא כשיר או בספק, ובכל חלק האחרון ראשון. near: הסגלים שנוגעים אליי, והפצועים שלהם לפני של כל השאר. */
export function buildUpdates(raw: RawBundle, owner: Owners, transfers: Map<number, LiveTransfer>, near: (number | null)[] = []): Update[] {
  const out: Update[] = [];
  const nameOf = new Map(raw.bootstrap.elements.map((e) => [e.id, e.web_name]));
  const when = movedAt(raw);
  const accepted = raw.transactions.filter((t) => t.result === "a").map((t) => ({ ...t, at: when(t) }));
  const ms = (iso?: string | null) => (iso ? Date.parse(iso) : 0);
  // "עכשיו" לפי הנתון האחרון, כדי שגם צילום מצב ישן ייראה נכון
  const now = Math.max(0, ...accepted.map((t) => ms(t.at)), ...raw.bootstrap.elements.map((e) => ms(e.news_added)));
  const isRecent = (iso?: string | null) => now - ms(iso) <= RECENT;

  for (const e of raw.bootstrap.elements) {
    const base = { playerId: e.id, ownerId: owner.get(e.id) ?? null };
    const held = base.ownerId !== null;
    const news = readAvailability(e.news);
    const at = e.news_added ?? null;

    if (hasLeft(e)) {
      // מי שעזב מעניין אם מישהו עוד מחזיק בו, או אם זה קרה בחלון הנוכחי
      if (held || inWindow(at)) out.push({ ...base, id: `left-${e.id}`, kind: "left", at, text: news.text });
      continue;
    }
    if (held && e.status !== "a") {
      out.push({ ...base, id: `status-${e.id}-${e.status}`, kind: canPlay(e.status) ? "doubt" : "out", at, text: news.text });
    }
    // FPL מוחק את ההודעה ומעדכן את התאריך כשהשחקן שוב כשיר
    if (held && e.status === "a" && !e.news && e.chance_of_playing_next_round === 100 && isRecent(at)) {
      out.push({ ...base, id: `back-${e.id}-${at}`, kind: "back", at, text: "FPL מסמן אותו שוב ככשיר" });
    }
    const t = transfers.get(e.id);
    if (t && t.stage !== "stays" && held) {
      out.push({ ...base, id: `transfer-${e.id}`, kind: "transfer", at: t.at, text: t.note, source: t.source });
    }
    if (inWindow(e.added)) out.push({ ...base, id: `new-${e.id}`, kind: "new", at: e.added ?? null, text: "נוסף עכשיו ל-FPL" });
  }

  for (const t of accepted.filter((x) => isRecent(x.at))) {
    out.push({ id: `claim-${t.id}`, kind: "claim", playerId: t.element_in, ownerId: t.entry, at: t.at, text: `נלקח במקום \u2068${nameOf.get(t.element_out) ?? "?"}\u2069` });
  }
  const rank = (u: Update) => (!isInjury(u) ? near.length + 1 : near.includes(u.ownerId) ? near.indexOf(u.ownerId) : near.length);
  return out.sort((a, b) => rank(a) - rank(b) || newestFirst(a, b)).slice(0, MAX);
}

/** כמה כשירים צריך בכל עמדה כדי שיישאר גם מחליף */
const COMFORT: Record<Pos, number> = { 1: 1, 2: 4, 3: 4, 4: 2 };

/** תור ה-waiver, ומי חסר לכל מנג'ר */
export function buildRace(raw: RawBundle, owner: Owners): RaceRow[] {
  return raw.league.league_entries
    .flatMap((e) => (e.entry_id === null ? [] : [{ entryId: e.entry_id, pick: e.waiver_pick ?? null }]))
    .sort((a, b) => (a.pick ?? 99) - (b.pick ?? 99))
    .map((row) => {
      const squad = raw.bootstrap.elements.filter((e) => owner.get(e.id) === row.entryId);
      const ids = (test: (e: RawElement) => boolean) => squad.filter(test).sort((a, b) => b.total_points - a.total_points).map((e) => e.id);
      return {
        ...row,
        out: ids((e) => !canPlay(e.status)),
        doubt: ids((e) => e.status === "d"),
        needs: LINES.filter((type) => {
          const line = squad.filter((e) => e.element_type === type);
          const fit = line.filter((e) => canPlay(e.status)).length;
          return fit < line.length && fit < COMFORT[type];
        }),
      };
    });
}
