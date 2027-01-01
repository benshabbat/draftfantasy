"use client";

import { useEffect, useState } from "react";
import { LINE_OPTIONS } from "@/lib/format";
import { bestLineup, edge, threats, total } from "@/lib/league/lineup";
import { waiverRan } from "@/lib/league/round";
import { roundReplacement, roundSwaps } from "@/lib/market/swaps";
import type { Rated, RoundPicks } from "@/lib/types";
import { useLeague, useLive, useMyEntryId, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { MarketPending } from "@/components/shared/MarketPending";
import { NextFixtures } from "@/components/shared/NextFixtures";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { When } from "@/components/shared/text";
import { Pending, Segmented } from "@/components/shared/ui";
import { Forecast } from "./NextLineup";
import { PickList, PickTitle } from "./Pick";

/** נגד מי אני בכל מחזור, ומי מהפנויים הכי יחזק אותי בו */
export function RoundPlan() {
  const market = useLeague((s) => s.market);
  const managers = useLive((d) => d.managers);
  const [chosen, setChosen] = useState<number | null>(null);
  const gw = chosen ?? market?.calendar[0]?.gw ?? null;
  const near = market?.byRound.find((r) => r.gw === gw);
  const far = useLeague((s) => (gw === null ? undefined : s.plans[gw]));
  const loadPlan = useLeague((s) => s.loadPlan);
  const missing = market !== null && gw !== null && !near;
  useEffect(() => { if (missing) void loadPlan(gw!); }, [missing, gw, loadPlan]);

  if (!market) return <MarketPending loading="מחשב המלצות" failed="ההמלצות לא נטענו." />;
  if (gw === null) return <p className="empty">העונה נגמרה, אין עוד מחזורים.</p>;
  const plan = near ?? far;
  return (
    <div className="round-plan">
      <div className="round-strip"><Segmented
        label="מחזור"
        options={market.calendar.map((c) => ({ id: c.gw, label: <span className="round-tab"><small>מחזור {c.gw}</small><bdi>{(c.rivalId !== null && managers[c.rivalId]?.manager) || "אין יריב"}</bdi></span> }))}
        value={gw}
        onChange={setChosen}
      /></div>
      {plan ? <Plan key={gw} plan={plan} far={!near} /> : <Pending error={far === null} loading="מחשב את המחזור" failed="המחזור לא נטען." retry={() => void loadPlan(gw)} />}
    </div>
  );
}

function Plan({ plan, far }: { plan: RoundPicks; far: boolean }) {
  const keep = useSettings((s) => s.keep);
  const me = useMyEntryId();
  const ran = useLive((d) => waiverRan(plan, d.updatedAt));
  if (!Object.values(plan.games).some((l) => l.length)) return <p className="empty">עוד אין משחקים קבועים למחזור {plan.gw}.</p>;
  const { swaps, squad } = roundSwaps(plan, keep);
  const before = bestLineup(plan.mine)?.xi;
  const after = bestLineup(squad)?.xi;
  const rival = bestLineup(plan.rival)?.xi;
  const taken = new Set(swaps.map((s) => s.rec.id));
  return (
    <>
      {/* אחרי שה-waiver רץ המועד שנשאר כתוב כבר בראש השוק */}
      {!ran && (
        <dl className="round-facts">
          <When label="בקשות waiver עד" at={plan.waivers} />
          <When label="נעילת ההרכב" at={plan.deadline} />
        </dl>
      )}
      {before && plan.rivalId !== null && <Forecast mine={before} squad={plan.rival} rivalId={plan.rivalId} meId={me} title={`מולך במחזור ${plan.gw}:`} />}

      <section className="picks">
        <h2>את מי להביא</h2>
        <PickList list={swaps} games={plan.games} empty="אין פנוי שמחזק את ההרכב שלך במחזור הזה. עדיף להישאר עם מי שיש." />
        {swaps.length > 0 && after && rival && before && <p className="how">{outlook(total(before), total(after), total(rival))}</p>}
      </section>

      {rival && (
        <section className="picks">
          <h2>ממי להיזהר</h2>
          <Threats list={threats(rival)} games={plan.games} />
        </section>
      )}

      {LINE_OPTIONS.map(({ id, label }) => {
        const list = plan.free.filter((r) => r.type === id && !taken.has(r.id));
        return list.length > 0 && (
          <section key={id} className="picks">
            <h3>עוד פנויים: {label}</h3>
            <PickList list={list.map((rec) => ({ rec, out: roundReplacement(rec, plan.mine, keep) }))} games={plan.games} empty="" />
          </section>
        );
      })}
      <p className="how">
        {far && "זה מחזור רחוק, אז זו הערכה גסה: הסגלים, הכושר והפציעות הם של עכשיו. "}
        {ran && "ה-waiver של המחזור הזה כבר רץ, אז מי שנעול עד ה-waiver הבא לא מופיע כאן. "}
        הסדר לפי הנקודות שצפויות מכל שחקן באותו שבוע: הסיכוי שיפתח, הסטטיסטיקה שלו והיריבה. ירוק: משחק נוח, אדום: קשה. שחקן שסימנת לא להציע להחליף לא יופיע כמי שיוצא.
      </p>
    </>
  );
}

/** מה החילופים משנים מול היריב הזה */
function outlook(before: number, after: number, rival: number) {
  const [was, now] = [edge(before, rival), edge(after, rival)];
  const gain = Math.round((after / Math.max(1e-9, before) - 1) * 100);
  return `יחד הם מחזקים את ההרכב שלך ב-${gain}%. ${was === now ? `על הנייר עדיין ${now}` : `על הנייר ${now}, במקום ש${was}`}.`;
}

type Games = RoundPicks["games"];
/** השחקנים הכי חזקים של היריב, והמשחקים שלהם באותו מחזור */
export const Threats = ({ list, games, lined }: { list: Rated[]; games: Games; lined?: boolean }) => <ol className={lined ? "threats lined" : "threats"}>{list.map((t) => <Threat key={t.id} id={t.id} games={games} />)}</ol>;

function Threat({ id, games }: { id: number; games: Games }) {
  const p = usePlayer(id);
  if (!p) return null;
  return (
    <li>
      <PlayerButton id={p.id}><PlayerIcon player={p} /><PickTitle p={p} team={false} /></PlayerButton>
      <NextFixtures player={p} games={games[p.teamId] ?? []} />
    </li>
  );
}
