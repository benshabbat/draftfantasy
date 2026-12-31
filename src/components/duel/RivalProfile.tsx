"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { fmtDay, POS_NAME } from "@/lib/format";
import { bestLineup } from "@/lib/league/lineup";
import { rivalProfile } from "@/lib/league/rival";
import { placesOf } from "@/lib/league/season-stats";
import { useLeague, useLive, useMyEntryId, usePlayer } from "@/stores/league-provider";
import { Forecast, LineupPitch } from "@/components/market/NextLineup";
import { Threat } from "@/components/market/RoundPlan";
import { TeamName } from "@/components/shared/Crest";
import { MarketPending } from "@/components/shared/MarketPending";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";

/** מי היריב: מצב בטבלה, במה הוא חזק וחלש, ההרכב הצפוי, ואיך הוא מתנהג בשוק */
export function RivalProfileView() {
  const live = useLive((d) => d);
  const market = useLeague((s) => s.market);
  const season = useLeague((s) => s.season);
  const loadSeason = useLeague((s) => s.loadSeason);
  const me = useMyEntryId();
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { void loadSeason(); }, [loadSeason]);

  const next = live.next?.opponentEntryId ?? null;
  const others = live.table.filter((r) => !r.isMe);
  const id = picked ?? next ?? others[0]?.entryId ?? null;
  const r = useMemo(() => (market && id !== null ? rivalProfile(live, market, id, me) : null), [live, market, id, me]);
  if (!market) return <MarketPending loading="אוסף נתונים על היריב" failed="הנתונים על היריב לא נטענו." />;
  if (!r || id === null) return <p className="empty">אין יריבים בליגה.</p>;

  const row = others.find((x) => x.entryId === id);
  const mine = bestLineup(market.squads[me] ?? [])?.xi;
  const places = season ? placesOf(season.managers, id) : [];
  const half = (season?.managers.length ?? 0) / 2;
  const strong = places.filter((p) => p.place <= half).slice(0, 3), weak = places.filter((p) => p.place > half).slice(-3).reverse();
  const say = (list: typeof places) => list.map((p) => `${p.title} (מקום ${p.place})`).join(", ");
  const gw = live.next?.gw;

  return (
    <div className="profile">
      <header>
        <div>
          <h2><ManagerName entryId={id} /></h2>
          <p><bdi>{live.managers[id]?.team}</bdi>{id === next && <>, <b>היריב שלך במחזור {gw}</b></>}</p>
        </div>
        <label className="sort-by">על מי <select value={id} onChange={(e) => setPicked(Number(e.target.value))}>{others.map((x) => <option key={x.entryId} value={x.entryId}>{x.manager}{x.entryId === next ? " (הבא)" : ""}</option>)}</select></label>
      </header>

      <dl className="round-facts">
        {row && <div><dt>בטבלה</dt><dd>מקום {r.place}, {row.total} נק&apos;</dd></div>}
        {r.score !== null && <div><dt>מחזור {live.gw}</dt><dd>{r.score} נק&apos;, ועוד {r.benched} על הספסל</dd></div>}
        {r.pick !== null && <div><dt>תור ה-waiver</dt><dd>{r.pick}{r.ahead !== null && (r.ahead ? ", לפניך" : ", אחריך")}</dd></div>}
        {r.meetings.length > 0 && <div><dt>{r.meetings.length > 1 ? "נפגשים במחזורים" : "נפגשים במחזור"}</dt><dd>{r.meetings.join(", ")}</dd></div>}
      </dl>

      <div className="profile-grid">
        <Box title="במה הוא חזק ובמה חלש">
          {!season ? <p className="empty">טוען את נתוני העונה.</p> : (
            <>
              {strong.length > 0 && <p><b data-good>חזק:</b> {say(strong)}.</p>}
              {weak.length > 0 && <p><b data-bad>חלש:</b> {say(weak)}.</p>}
              <small>מתוך {season.managers.length} הסגלים, לפי העונה של השחקנים שיש לו עכשיו.</small>
            </>
          )}
        </Box>
        <Box title="איפה אפשר לפגוע בו">
          {r.needs.length > 0 && <p>כמעט אין לו כשירים ב: {r.needs.map((n) => POS_NAME[n]).join(", ")}.</p>}
          <Names label="לא כשירים" ids={r.out} />
          <Names label="בספק" ids={r.doubt} />
          <Names label="משחק קשה במחזור הבא" ids={r.hard} />
          {!r.needs.length && !r.out.length && !r.doubt.length && !r.hard.length && <p>כל הסגל כשיר, ואין לו משחקים קשים במחזור הבא.</p>}
        </Box>
        {r.threats.length > 0 && <Box title="ממי להיזהר"><ol className="threats">{r.threats.map((t) => <Threat key={t.id} t={t} games={market.byRound.find((x) => x.gw === gw)?.games ?? {}} />)}</ol></Box>}
        {r.clashes.length > 0 && (
          <Box title="שחקנים שנפגשים">
            <ul>{r.clashes.map((c) => (
              <li key={c.hisTeam}>
                <p className="route"><TeamName team={c.myTeam} /><i>נגד</i><TeamName team={c.hisTeam} /></p>
                <Names label="שלך" ids={c.mine} /><Names label="שלו" ids={c.his} />
              </li>
            ))}</ul>
          </Box>
        )}
        <Box title="איך הוא מתנהג בשוק">
          <p>{r.done.length ? `ביצע ${r.done.length === 1 ? "חילוף אחד" : `${r.done.length} חילופים`} לאחרונה` : "לא ביצע חילופים לאחרונה"}{r.lost > 0 && `, וב${r.lost === 1 ? "בקשה אחת" : `-${r.lost} בקשות`} הקדימו אותו`}.</p>
          <ul>{r.done.slice(0, 4).map((c) => <Swap key={c.id} inId={c.inId} outId={c.outId} at={c.at} />)}</ul>
        </Box>
      </div>

      {r.lineup && gw && <section><h2>ההרכב הצפוי שלו למחזור {gw}</h2><LineupPitch lineup={r.lineup} gw={gw} side="rival" /><p className="how">זה ההרכב הכי חזק שהוא יכול להעמיד לפי הציונים שלנו. מה שהוא באמת בחר מתפרסם רק אחרי הנעילה.</p></section>}
      {mine && gw && <Forecast mine={mine} squad={market.squads[id]} rivalId={id} meId={me} title={id === next ? "מולך במחזור הבא:" : "אילו נפגשתם במחזור הבא:"} />}
    </div>
  );
}

const Box = ({ title, children }: { title: string; children: ReactNode }) => <section className="panel"><h2>{title}</h2>{children}</section>;

function Names({ label, ids }: { label: string; ids: number[] }) {
  return ids.length > 0 && <p className="swap">{label}: {ids.map((id) => <Name key={id} id={id} />)}</p>;
}
function Name({ id }: { id: number }) {
  const p = usePlayer(id);
  const openPlayer = useLeague((s) => s.openPlayer);
  return p ? <button onClick={() => openPlayer(id)}><PlayerName id={id} name={p.name} /></button> : null;
}
function Swap({ inId, outId, at }: { inId: number; outId: number; at: string }) {
  return <li className="swap">הביא <Name id={inId} /> במקום <Name id={outId} /><small>{fmtDay(at)}</small></li>;
}
