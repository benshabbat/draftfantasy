/** שאלות על העימותים של המחזור. compose דואג שבעימות שלי אני תמיד בצד a. */
import type { Duel, LiveState } from "@/lib/types";

/** הצד בעימות, לפי הצבעים: כחול שלי, כתום של היריב */
export type SideTone = "mine" | "rival";

export const myDuel = (d: Pick<LiveState, "duels"> | null | undefined): Duel | undefined => d?.duels.find((x) => x.a.isMe);
/** המספר של היריב שלי במחזור הנוכחי */
export const myRivalId = (d: Pick<LiveState, "duels"> | null | undefined) => myDuel(d)?.b.entryId;

/** כל 30 השחקנים שבעימות */
export const duelPlayers = (d: Duel | undefined) => (d ? [...d.a.slots, ...d.b.slots].map((s) => s.id) : []);
/** FPL סגר את המחזור, והתוצאות כבר לא ישתנו */
export const isOfficial = (d: Pick<LiveState, "duels">) => d.duels.every((x) => x.finished);
/** עד הנעילה FPL לא מראה את ההרכבים */
export const lineupsHidden = (d: Duel) => duelPlayers(d).length === 0;
