"use client";

import { summarize, type Season } from "@/lib/season";
import type { PlayerGame, PlayerLive } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { Crest } from "./Crest";

const LAST = 8;

/** העונה של השחקן: משחקים אחרונים, מספרים, ומה הם אומרים */
export function PlayerSeason({ p }: { p: PlayerLive }) {
  const games = useLeague((s) => s.history[p.id]);
  const demo = useLeague((s) => s.data?.demo ?? false);
  if (games === undefined) return <section><h3>העונה שלו</h3><p className="empty">טוען משחקים</p></section>;
  if (!games?.length) {
    return <section><h3>העונה שלו</h3><p className="empty">{demo ? "בהדגמה יש פירוט רק ל-Barry. בנתונים חיים הוא מופיע לכל שחקן." : games ? "עוד לא שיחק העונה." : "הפירוט לא נטען. אפשר לסגור ולפתוח שוב."}</p></section>;
  }
  const s = summarize(games, p.type);
  return (
    <>
      <section><h3>המשחקים האחרונים <small>האחרון מימין</small></h3><Bars games={games.slice(-LAST)} /></section>
      <section>
        <h3>העונה שלו</h3>
        <Insight s={s} />
        <dl className="season">{cells(s, p).map(([label, value, extra]) => <div key={label}><dt>{label}</dt><dd><b className="num">{value}</b>{extra && <small>{extra}</small>}</dd></div>)}</dl>
      </section>
    </>
  );
}

const one = (n: number) => n.toFixed(1);

function cells(s: Season, p: PlayerLive): [label: string, value: string | number, extra?: string][] {
  return [
    ["ממוצע למשחק", one(s.average)],
    ["5 אחרונים", one(s.last5)],
    ["ממוצע בבית", one(s.home)],
    ["ממוצע בחוץ", one(s.away)],
    ["פתח בהרכב", s.starts, `מתוך ${s.played} ששיחק`],
    ["דקות למשחק", s.played ? Math.round(s.minutes / s.played) : 0],
    ...(p.type === 1 ? [["הצלות", s.saves] as [string, number]] : [
      ["שערים", s.goals, `xG ${one(s.xg)}`] as [string, number, string],
      ["בישולים", s.assists, `xA ${one(s.xa)}`] as [string, number, string],
      ["פעולות הגנה", s.defHits, "משחקים עם 2 נק'"] as [string, number, string],
    ]),
    ...(p.type <= 3 ? [["שער נקי", s.cleanSheets] as [string, number]] : []),
    ["בונוס", s.bonus],
  ];
}

/** משפט אחד על מה שהמספרים מראים, רק כשהפער ברור */
function Insight({ s }: { s: Season }) {
  const trend = s.last5 - s.average;
  const luck = s.goals - s.xg;
  const text = [
    trend >= 1 ? "בעלייה: 5 המשחקים האחרונים טובים מהממוצע שלו." : trend <= -1 ? "בירידה: 5 המשחקים האחרונים חלשים מהממוצע שלו." : null,
    luck >= 2 ? "כבש יותר ממה שהמצבים שלו מצדיקים." : luck <= -2 ? "מגיע למצבים, אבל כבש פחות ממה שהם מצדיקים." : null,
  ].filter(Boolean).join(" ");
  return text ? <p className="insight">{text}</p> : null;
}

function Bars({ games }: { games: PlayerGame[] }) {
  const top = Math.max(6, ...games.map((g) => g.points));
  return (
    <ol className="bars">
      {games.map((g) => {
        const did = [g.goals && `${g.goals} שערים`, g.assists && `${g.assists} בישולים`, g.bonus && `${g.bonus} בונוס`].filter(Boolean).join(", ");
        const text = `מחזור ${g.gw}, ${g.home ? "בבית" : "בחוץ"} מול ${g.opponent}, ${g.score}. ${g.minutes} דקות, ${g.points} נקודות${did ? `, ${did}` : ""}`;
        return (
          <li key={`${g.gw}${g.opponent}`} title={text} aria-label={text} data-off={g.minutes === 0 || undefined}>
            <b className="num">{g.minutes ? g.points : "–"}</b>
            <i style={{ height: `${(Math.max(0, g.points) / top) * 100}%` }} data-high={g.points >= 6 || undefined} />
            <Crest team={g.opponent} />
            <small>{g.home ? "בית" : "חוץ"}</small>
          </li>
        );
      })}
    </ol>
  );
}
