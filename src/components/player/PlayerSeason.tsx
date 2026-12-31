"use client";

import { useState } from "react";
import { fmtNum, venue, venueAt } from "@/lib/format";
import { HIGH, isHigh, shownPoints, summarize, type Season } from "@/lib/league/season";
import { RECENT_ROUNDS } from "@/lib/player/role";
import type { PlayerGame, PlayerLive, Pos } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { Fact, Min } from "@/components/shared/text";
import { GameStory } from "./GameStory";

const LAST = 8;

/** תקציר העונה בכרטיס: משחקים אחרונים ומה הם אומרים. הפירוט המלא בחלון נפרד. */
export function PlayerSeason({ p, onMore }: { p: PlayerLive; onMore: () => void }) {
  const d = useLeague((s) => s.details[p.id]);
  return (
    <section>
      <h3>המשחקים האחרונים {!!d?.games.length && <small>האחרון מימין</small>}</h3>
      {d?.games.length ? <><Recent games={d.games.slice(-LAST)} type={p.type} /><Insight s={summarize(d.games, p.type)} /></> : <NoGames id={p.id} />}
      <button className="solid more-btn" onClick={onMore}>כל המשחקים והדקות</button>
    </section>
  );
}

/** למה אין משחקים להציג */
export function NoGames({ id }: { id: number }) {
  const d = useLeague((s) => s.details[id]);
  const demo = useLeague((s) => s.data?.demo ?? false);
  return (
    <p className="empty">
      {d === undefined ? "טוען משחקים" : d === null ? "הפירוט לא נטען. אפשר לסגור ולפתוח שוב." : demo ? "בהדגמה יש היסטוריה רק ל-Barry. בנתונים חיים היא מופיעה לכל שחקן." : "עוד לא שיחק העונה."}
    </p>
  );
}

/** המספרים של העונה */
export function SeasonGrid({ games, type }: { games: PlayerGame[]; type: Pos }) {
  return (
    <dl className="season">
      {cells(summarize(games, type), type).map(([label, value, extra]) => <Fact key={label} label={label}><b className="num">{value}</b>{extra && <small>{extra}</small>}</Fact>)}
    </dl>
  );
}

const one = (n: number) => n.toFixed(1);

type Cell = [label: string, value: string | number, extra?: string];

function cells(s: Season, type: Pos): Cell[] {
  const list: (Cell | false)[] = [
    ["דקות", fmtNum(s.minutes), `${s.played ? Math.round(s.minutes / s.played) : 0} למשחק`],
    ["שיחק", s.played, `${s.starts} בהרכב`],
    ["נק' למשחק", one(s.average), `${one(s.per90)} ל-90 דק'`],
    [`${RECENT_ROUNDS} אחרונים`, one(s.last5), "נק' למשחק"],
    ["בית", one(s.home), `${one(s.away)} בחוץ`],
    type > 1 && ["שערים", s.goals, `xG ${one(s.xg)}`],
    type > 1 && ["בישולים", s.assists, `xA ${one(s.xa)}`],
    type < 4 && ["שער נקי", s.cleanSheets],
    type === 1 && ["הצלות", s.saves],
    type > 1 && ["פעולות הגנה", s.defHits, "משחקים עם 2 נק'"],
    ["בונוס", s.bonus],
  ];
  return list.filter((c) => c !== false);
}

/** משפט אחד על מה שהמספרים מראים, רק כשהפער ברור */
function Insight({ s }: { s: Season }) {
  const trend = s.last5 - s.average;
  const luck = s.goals - s.xg;
  const last = `${RECENT_ROUNDS} המשחקים האחרונים`;
  const text = [
    trend >= 1 ? `בעלייה: ${last} טובים מהממוצע שלו.` : trend <= -1 ? `בירידה: ${last} חלשים מהממוצע שלו.` : null,
    luck >= 2 ? "כבש יותר ממה שהמצבים שלו מצדיקים." : luck <= -2 ? "מגיע למצבים, אבל כבש פחות ממה שהם מצדיקים." : null,
  ].filter(Boolean).join(" ");
  return text ? <p className="insight">{text}</p> : null;
}

/** עמודה לכל משחק. לחיצה מסבירה מה הוא עשה בו. */
function Recent({ games, type }: { games: PlayerGame[]; type: Pos }) {
  const [gw, setGw] = useState<number | null>(null);
  const top = Math.max(HIGH, ...games.map((g) => g.points));
  const picked = games.find((g) => g.gw === gw) ?? games.at(-1)!;
  return (
    <>
      <div className="bars" role="group" aria-label="בחירת משחק">
        {games.map((g) => (
          <button key={`${g.gw}${g.opponent}`} aria-pressed={g === picked} onClick={() => setGw(g.gw)} data-off={g.minutes === 0 || undefined}
            aria-label={`מחזור ${g.gw}, ${venueAt(g.home)} מול ${g.opponent}, ${g.minutes} דקות, ${g.points} נקודות`}>
            <b className="num">{shownPoints(g)}</b>
            <i style={{ height: `${(Math.max(0, g.points) / top) * 100}%` }} data-high={isHigh(g) || undefined} />
            <Crest team={g.opponent} />
            <small>{venue(g.home)}</small>
            <small><Min n={g.minutes} /></small>
          </button>
        ))}
      </div>
      <GameStory g={picked} type={type} heading />
    </>
  );
}
