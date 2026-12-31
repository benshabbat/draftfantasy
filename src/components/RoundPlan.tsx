"use client";

import { useEffect, useState } from "react";
import { fmtDay, fmtTime } from "@/lib/format";
import { bestLineup, edge, total } from "@/lib/lineup";
import { roundReplacement, roundSwaps } from "@/lib/market";
import type { Rated, RoundPicks } from "@/lib/types";
import { useLeague, useLive, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { Pick, POSITIONS } from "./MarketView";
import { NextFixtures } from "./NextFixtures";
import { Forecast } from "./NextLineup";
import { PlayerIcon, PlayerLabel } from "./PlayerIcon";
import { Pending, Segmented } from "./ui";

/** נגד מי אני בכל מחזור, ומי מהפנויים הכי יחזק אותי בו */
export function RoundPlan() {
  const market = useLeague((s) => s.market);
  const error = useLeague((s) => s.marketError);
  const loadMarket = useLeague((s) => s.loadMarket);
  const managers = useLive((d) => d.managers);
  const [chosen, setChosen] = useState<number | null>(null);
  const gw = chosen ?? market?.calendar[0]?.gw ?? null;
  const near = market?.byRound.find((r) => r.gw === gw);
  const far = useLeague((s) => (gw === null ? undefined : s.plans[gw]));
  const loadPlan = useLeague((s) => s.loadPlan);
  const missing = market !== null && gw !== null && !near;
  useEffect(() => { if (missing) void loadPlan(gw!); }, [missing, gw, loadPlan]);

  if (!market) return <Pending error={error} loading="מחשב המלצות" failed="ההמלצות לא נטענו." retry={() => void loadMarket()} />;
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
  const me = useLive((d) => Number(Object.entries(d.managers).find(([, m]) => m.isMe)?.[0] ?? 0));
  if (!Object.values(plan.games).some((l) => l.length)) return <p className="empty">עוד אין משחקים קבועים למחזור {plan.gw}.</p>;
  const { swaps, squad } = roundSwaps(plan, keep);
  const before = bestLineup(plan.mine)?.xi;
  const after = bestLineup(squad)?.xi;
  const rival = bestLineup(plan.rival)?.xi;
  const threats = [...(rival ?? [])].sort((a, b) => b.score - a.score).slice(0, 3);
  const taken = new Set(swaps.map((s) => s.rec.id));
  return (
    <>
      <dl className="round-facts">
        {plan.waivers && <div><dt>בקשות waiver עד</dt><dd>{fmtDay(plan.waivers)}, {fmtTime(plan.waivers)}</dd></div>}
        {plan.deadline && <div><dt>נעילת ההרכב</dt><dd>{fmtDay(plan.deadline)}, {fmtTime(plan.deadline)}</dd></div>}
      </dl>
      {before && plan.rivalId !== null && <Forecast mine={before} squad={plan.rival} rivalId={plan.rivalId} meId={me} title={`מולך במחזור ${plan.gw}:`} />}

      <section className="picks">
        <h2>את מי להביא</h2>
        {swaps.length ? <ol>{swaps.map((s) => <Pick key={s.rec.id} rec={s.rec} out={s.out} games={plan.games} />)}</ol> : <p className="empty">אין פנוי שמחזק את ההרכב שלך במחזור הזה. עדיף להישאר עם מי שיש.</p>}
        {swaps.length > 0 && after && rival && before && <p className="how">{outlook(total(before), total(after), total(rival))}</p>}
      </section>

      {threats.length > 0 && (
        <section className="picks">
          <h2>ממי להיזהר</h2>
          <ol className="threats">{threats.map((t) => <Threat key={t.id} t={t} games={plan.games} />)}</ol>
        </section>
      )}

      {POSITIONS.map((p) => {
        const list = plan.free.filter((r) => r.type === p.id && !taken.has(r.id));
        return list.length > 0 && (
          <section key={p.id} className="picks">
            <h3>עוד פנויים: {p.label}</h3>
            <ol>{list.map((r) => <Pick key={r.id} rec={r} out={roundReplacement(r, plan.mine, keep)} games={plan.games} />)}</ol>
          </section>
        );
      })}
      <p className="how">
        {far && "זה מחזור רחוק, אז זו הערכה גסה: הסגלים, הכושר והפציעות הם של עכשיו. "}
        הציונים לפי כושר, דקות משחק וקושי היריבה באותו שבוע. ירוק: משחק נוח, אדום: קשה. שחקן שסימנת לא להציע להחליף לא יופיע כמי שיוצא.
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

function Threat({ t, games }: { t: Rated; games: RoundPicks["games"] }) {
  const p = usePlayer(t.id);
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  return (
    <li>
      <button onClick={() => openPlayer(p.id)}><PlayerIcon player={p} /><span className="pick-name"><PlayerLabel player={p} /><small>כושר {p.form.toFixed(1)}, {p.total} נק&apos;</small></span></button>
      <NextFixtures player={p} games={games[p.teamId] ?? []} />
    </li>
  );
}
