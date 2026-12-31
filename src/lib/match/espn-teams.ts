/** איך מוצאים קבוצה של FPL בתשובות של ESPN. */
import { espnTeam } from "@/lib/crests";
import { shortNames } from "@/lib/league/raw";
import type { RawBootstrap } from "@/lib/types";

/** המספר של קבוצה ב-ESPN, לפי המספר שלה ב-FPL */
export type EspnId = (team: number) => number | undefined;
export function espnIds(b: Pick<RawBootstrap, "teams">): EspnId {
  const short = shortNames(b);
  return (team) => espnTeam(short.get(team) ?? "");
}

/** החלק של קבוצה אחת, מתוך רשימה של שתי הקבוצות במשחק */
export const ofTeam = <T extends { team: { id: string } }>(list: T[], espnId: EspnId, team: number) => list.find((x) => Number(x.team.id) === espnId(team));
