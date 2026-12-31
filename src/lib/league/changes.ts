import { STATUS_NAME } from "@/lib/format";
import { canPlay, readAvailability } from "@/lib/player/availability";
import type { LiveState, PlayerLive } from "@/lib/types";
import { myRivalId } from "./duel";
import { toneOf, type Tone } from "./ownership";

export interface Change {
  id: string;
  at: string;
  playerId: number;
  name: string;
  label: string;
  detail: string;
  tone: Tone;
  /** null כשזה לא עדכון של ניקוד */
  points: number | null;
}

const EVENTS: [keyof PlayerLive, string][] = [
  ["goals", "שער"], ["assists", "בישול"], ["red", "כרטיס אדום"], ["penSaved", "פנדל נעצר"], ["penMissed", "פנדל הוחמץ"], ["ownGoals", "שער עצמי"],
];
const ORDER: Tone[] = ["mine", "rival", "league", "free"];

export const changeTitle = (c: Change) => `${c.label}: ${c.name}`;

/** מה השתנה בין שני עדכונים: אירועים במשחק, כשירות, ומי לקח או שחרר שחקן. */
export function diff(prev: LiveState, next: LiveState): Change[] {
  if (prev.gw !== next.gw) return [];
  const rival = myRivalId(next);
  const holder = (ownerId: number | null) => {
    const o = ownerId === null ? null : next.managers[ownerId];
    return o ? (o.isMe ? "שלך" : `של \u2068${o.manager}\u2069`) : "פנוי";
  };
  const out: Change[] = [];

  for (const p of Object.values(next.players)) {
    const q = prev.players[p.id];
    const add = (key: string, label: string, detail = holder(p.ownerId), points: number | null = null) =>
      out.push({ id: `${p.id}-${key}`, at: next.updatedAt, playerId: p.id, name: p.name, label, detail, points, tone: toneOf(p.ownerId, next.managers, rival) });

    if (!q) {
      if (p.ownerId !== null) add(`owner-${p.ownerId}`, "הצטרף לסגל");
      continue;
    }
    for (const [k, label] of EVENTS) if (Number(p[k]) > Number(q[k])) add(`${k}-${p[k]}`, label, undefined, p.points);
    if (p.ownerId !== q.ownerId) {
      add(`owner-${p.ownerId}`, p.ownerId === null ? "שוחרר" : "הצטרף לסגל", p.ownerId === null ? `היה ${holder(q.ownerId)}, ועכשיו פנוי` : undefined);
    }
    if (p.status !== q.status) {
      const why = readAvailability(p.news).text;
      add(`status-${p.status}`, p.status === "a" ? "חזר לכשירות" : canPlay(p.status) ? "בספק" : STATUS_NAME[p.status] ?? "עדכון", [holder(p.ownerId), why].filter(Boolean).join(", "));
    }
  }
  return out.sort((a, b) => ORDER.indexOf(a.tone) - ORDER.indexOf(b.tone));
}
