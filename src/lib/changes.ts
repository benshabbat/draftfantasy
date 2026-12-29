import type { LiveState, PlayerLive } from "./types";

export type Tone = "mine" | "rival" | "league" | "free";

export interface Change {
  id: string;
  at: string;
  text: string;
  detail: string;
  tone: Tone;
  points: number;
  playerId: number;
}

const WATCH: [keyof PlayerLive, string][] = [
  ["goals", "שער"],
  ["assists", "בישול"],
  ["red", "כרטיס אדום"],
  ["penSaved", "פנדל נעצר"],
  ["penMissed", "פנדל הוחמץ"],
  ["ownGoals", "שער עצמי"],
];

/** מה השתנה בין שני עדכונים: שערים, בישולים ואירועים גדולים של שחקנים מהליגה. */
export function diff(prev: LiveState, next: LiveState): Change[] {
  if (prev.gw !== next.gw) return [];
  const rival = next.duels.find((d) => d.a.isMe)?.b.entryId ?? null;
  const out: Change[] = [];
  for (const p of Object.values(next.players)) {
    const q = prev.players[p.id];
    if (!q) continue;
    for (const [k, label] of WATCH) {
      if (Number(p[k]) <= Number(q[k])) continue;
      const owner = p.ownerId === null ? null : next.managers[p.ownerId];
      out.push({
        id: `${p.id}-${k}-${p[k]}`,
        at: next.updatedAt,
        text: `${label}: ${p.name}`,
        detail: owner ? (owner.isMe ? "שלך" : `של \u2068${owner.manager}\u2069`) : "פנוי",
        tone: owner?.isMe ? "mine" : p.ownerId === null ? "free" : p.ownerId === rival ? "rival" : "league",
        points: p.points,
        playerId: p.id,
      });
    }
  }
  const order: Tone[] = ["mine", "rival", "league", "free"];
  return out.sort((a, b) => order.indexOf(a.tone) - order.indexOf(b.tone));
}
