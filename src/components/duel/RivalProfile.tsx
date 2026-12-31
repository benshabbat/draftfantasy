"use client";

import { useMemo, useState } from "react";
import { count, fmtDay, inCount, POS_NAME } from "@/lib/format";
import { bestLineup } from "@/lib/league/lineup";
import { rivalProfile } from "@/lib/league/rival";
import { placesOf, placesText } from "@/lib/league/season-stats";
import { useLeague, useLive, useMyEntryId, useNextRivalId, useSeason } from "@/stores/league-provider";
import { Forecast, LineupPitch } from "@/components/market/NextLineup";
import { Threats } from "@/components/market/RoundPlan";
import { TeamName } from "@/components/shared/Crest";
import { MarketPending } from "@/components/shared/MarketPending";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerLink } from "@/components/shared/PlayerIcon";
import { Fact } from "@/components/shared/text";
import { Panel } from "@/components/shared/ui";

/** מי היריב: מצב בטבלה, במה הוא חזק וחלש, ההרכב הצפוי, ואיך הוא מתנהג בשוק */
export function RivalProfileView() {
  const live = useLive((d) => d);
  const market = useLeague((s) => s.market);
  const { season } = useSeason();
  const me = useMyEntryId();
  const [picked, setPicked] = useState<number | null>(null);

  const next = useNextRivalId();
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
        {row && <Fact label="בטבלה">מקום {r.place}, {row.total} נק&apos;</Fact>}
        {r.score !== null && <Fact label={`מחזור ${live.gw}`}>{r.score} נק&apos;, ועוד {r.benched} על הספסל</Fact>}
        {r.pick !== null && <Fact label="תור ה-waiver">{r.pick}{r.ahead !== null && (r.ahead ? ", לפניך" : ", אחריך")}</Fact>}
        {r.meetings.length > 0 && <Fact label={r.meetings.length > 1 ? "נפגשים במחזורים" : "נפגשים במחזור"}>{r.meetings.join(", ")}</Fact>}
      </dl>

      <div className="profile-grid">
        <Panel title="במה הוא חזק ובמה חלש">
          {!season ? <p className="empty">טוען את נתוני העונה.</p> : (
            <>
              {strong.length > 0 && <p><b data-good>חזק:</b> {placesText(strong)}.</p>}
              {weak.length > 0 && <p><b data-bad>חלש:</b> {placesText(weak)}.</p>}
              <small>מתוך {season.managers.length} הסגלים, לפי העונה של השחקנים שיש לו עכשיו.</small>
            </>
          )}
        </Panel>
        <Panel title="איפה אפשר לפגוע בו">
          {r.needs.length > 0 && <p>כמעט אין לו כשירים ב: {r.needs.map((n) => POS_NAME[n]).join(", ")}.</p>}
          <Names label="לא כשירים" ids={r.out} />
          <Names label="בספק" ids={r.doubt} />
          <Names label="משחק קשה במחזור הבא" ids={r.hard} />
          {!r.needs.length && !r.out.length && !r.doubt.length && !r.hard.length && <p>כל הסגל כשיר, ואין לו משחקים קשים במחזור הבא.</p>}
        </Panel>
        {r.threats.length > 0 && <Panel title="ממי להיזהר"><Threats list={r.threats} games={market.byRound.find((x) => x.gw === gw)?.games ?? {}} /></Panel>}
        {r.clashes.length > 0 && (
          <Panel title="שחקנים שנפגשים">
            <ul>{r.clashes.map((c) => (
              <li key={c.hisTeam}>
                <p className="route"><TeamName team={c.myTeam} /><i>נגד</i><TeamName team={c.hisTeam} /></p>
                <Names label="שלך" ids={c.mine} /><Names label="שלו" ids={c.his} />
              </li>
            ))}</ul>
          </Panel>
        )}
        <Panel title="איך הוא מתנהג בשוק">
          <p>{r.done.length ? `ביצע ${count(r.done.length, "חילוף אחד", "חילופים")} לאחרונה` : "לא ביצע חילופים לאחרונה"}{r.lost > 0 && `, ו${inCount(r.lost, "בקשה אחת", "בקשות")} הקדימו אותו`}.</p>
          <ul>{r.done.slice(0, 4).map((c) => <li key={c.id} className="swap">הביא <PlayerLink id={c.inId} /> במקום <PlayerLink id={c.outId} /><small>{fmtDay(c.at)}</small></li>)}</ul>
        </Panel>
      </div>

      {r.lineup && gw && <section><h2>ההרכב הצפוי שלו למחזור {gw}</h2><LineupPitch lineup={r.lineup} gw={gw} side="rival" /><p className="how">זה ההרכב הכי חזק שהוא יכול להעמיד לפי הציונים שלנו. מה שהוא באמת בחר מתפרסם רק אחרי הנעילה.</p></section>}
      {mine && gw && <Forecast mine={mine} squad={market.squads[id]} rivalId={id} meId={me} title={id === next ? "מולך במחזור הבא:" : "אילו נפגשתם במחזור הבא:"} />}
    </div>
  );
}

const Names = ({ label, ids }: { label: string; ids: number[] }) => ids.length > 0 && <p className="swap">{label}: {ids.map((id) => <PlayerLink key={id} id={id} />)}</p>;
