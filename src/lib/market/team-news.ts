/**
 * מי צפוי לפתוח במחזור הקרוב, לפי מה שהתפרסם על ההרכבים. זה הדבר שהכי משנה בהרכב, ו-FPL לא מפרסם אותו.
 * הרשימה בקובץ team-news.json. אותו קובץ מתעדכן גם בענף team-news, בלי לפרוס את האתר מחדש (ראו server/team-news.ts).
 */
import type { Source, Starts, TeamNews } from "@/lib/types";
import file from "./team-news.json";

const STARTS: Starts[] = ["yes", "doubt", "no"];
const isText = (x: unknown, max: number): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= max;
const isDate = (x: unknown): x is string => isText(x, 40) && !Number.isNaN(Date.parse(x));

function readSource(x: unknown): Source[] {
  const { name, url } = (x ?? {}) as Partial<Source>;
  return isText(name, 60) && isText(url, 400) && url.startsWith("https://") ? [{ name, url }] : [];
}

/** קורא קובץ שמגיע מהרשת. שורה לא תקינה נופלת לבד, וקובץ לא תקין כולו הוא null. */
export function readTeamNews(x: unknown): TeamNews | null {
  const { gw, at, players } = (x ?? {}) as Record<keyof TeamNews, unknown>;
  if (!Number.isInteger(gw) || !isDate(at) || !Array.isArray(players)) return null;
  return {
    gw: gw as number, at,
    players: players.flatMap((p: Record<string, unknown> | null) =>
      p && Number.isInteger(p.id) && STARTS.includes(p.starts as Starts) && isText(p.text, 200)
        ? [{ id: p.id as number, starts: p.starts as Starts, text: p.text, sources: Array.isArray(p.sources) ? p.sources.flatMap(readSource) : [] }] : []),
  };
}

/** מה שנפרס עם האתר */
export const TEAM_NEWS = readTeamNews(file)!;
/** המעודכן מבין השניים */
export const newest = (fresh: TeamNews | null) => (fresh && fresh.at > TEAM_NEWS.at ? fresh : TEAM_NEWS);
