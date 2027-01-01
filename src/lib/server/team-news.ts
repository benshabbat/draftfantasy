import "server-only";
import { DEMO, TEAM_NEWS_FEED } from "@/lib/config";
import { newest, readTeamNews, TEAM_NEWS } from "@/lib/market/team-news";
import { MINUTE, SEC } from "@/lib/time";
import type { TeamNews } from "@/lib/types";
import { cached, fetchJson } from "./http";

/** תוספת בלבד: אם הקובץ שבענף לא נטען, משתמשים במה שנפרס עם האתר */
export const getTeamNews = async (): Promise<TeamNews> =>
  DEMO ? TEAM_NEWS : newest(await cached("team-news", 5 * MINUTE, () => fetchJson<unknown>(TEAM_NEWS_FEED, 3 * SEC).then(readTeamNews, () => null)));
