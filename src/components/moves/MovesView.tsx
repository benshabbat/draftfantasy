"use client";

import { useEffect, useState } from "react";
import { fmtDay, fmtTime } from "@/lib/format";
import { hasRun, lastMove } from "@/lib/league/moves";
import type { Claim, MoveRound } from "@/lib/types";
import { useLeague, useLive, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { Icon } from "@/components/shared/icons";
import { MarketPending } from "@/components/shared/MarketPending";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { Segmented } from "@/components/shared/ui";

const when = (iso: string) => `${fmtDay(iso)}, ${fmtTime(iso)}`;
const swaps = (n: number) => (n === 0 ? "בלי חילופים" : n === 1 ? "חילוף אחד" : `${n} חילופים`);

/** מי ביקש, מי קיבל ומי לקח שחקן פנוי. שלי לחוד, ושל היריבים לחוד. */
export function MovesView() {
  const rounds = useLeague((s) => s.market?.rounds);
  return (
    <div className="page">
      <h1>חילופים ו-waiver</h1>
      {rounds ? <Rounds rounds={rounds} /> : <MarketPending loading="טוען את החילופים" failed="החילופים לא נטענו." />}
    </div>
  );
}

function Rounds({ rounds }: { rounds: MoveRound[] }) {
  const now = useLive((d) => d.updatedAt);
  const managers = useLive((d) => d.managers);
  const next = useLive((d) => d.next?.opponentEntryId ?? null);
  const loaded = useSettings((s) => s.loaded);
  const markMoves = useSettings((s) => s.markMoves);
  const [picked, setPicked] = useState<number | null>(null);
  const last = lastMove(rounds);
  useEffect(() => { if (loaded && last) markMoves(last); }, [loaded, last, markMoves]);

  const past = rounds.filter((r) => hasRun(r, now));
  const coming = rounds.filter((r) => !hasRun(r, now)).at(-1);
  const round = past.find((r) => r.gw === picked) ?? past[0];

  const of = (id: number) => round?.claims.filter((c) => c.entryId === id) ?? [];
  const done = (id: number) => of(id).filter((c) => c.result === "done").length;
  const ids = Object.keys(managers).map(Number);
  const me = ids.find((id) => managers[id]!.isMe);
  // היריב הבא ראשון, ואחריו מי שהחליף הכי הרבה
  const rivals = ids.filter((id) => id !== me).sort((a, b) => Number(b === next) - Number(a === next) || done(b) - done(a) || of(b).length - of(a).length);
  const quiet = rivals.filter((id) => !of(id).length);

  return (
    <>
      {coming?.waivers && <p className="notice"><Icon name="clock" />סבב ה-waiver של מחזור {coming.gw} ירוץ ב{when(coming.waivers)}. הבקשות יופיעו כאן אחריו.</p>}
      {past.length > 1 && <Segmented label="מחזור" options={past.map((r) => ({ id: r.gw, label: `מחזור ${r.gw}` }))} value={round?.gw ?? null} onChange={setPicked} />}
      {!round ? <p className="empty">עוד לא היו חילופים בליגה.</p> : (
        <>
          <p className="round-sum"><Summary round={round} /></p>
          <div className="split round">
            <section>
              <h2>היריבים</h2>
              <ul className="cards">{rivals.filter((id) => of(id).length).map((id) => (
                <li key={id} className="card">
                  <header><strong><ManagerName entryId={id} />{id === next && <i>היריב הבא</i>}</strong><span className="stage-tag">{swaps(done(id))}</span></header>
                  <Claims claims={of(id)} />
                </li>
              ))}</ul>
              {quiet.length > 0 && <p className="quiet">לא ביקשו ולא החליפו: {quiet.map((id) => <ManagerName key={id} entryId={id} />)}</p>}
            </section>
            {me !== undefined && (
              <aside className="panel">
                <header><h2>שלי</h2><span className="stage-tag">{swaps(done(me))}</span></header>
                {of(me).length ? <Claims claims={of(me)} mine /> : <p className="empty">לא ביקשת ולא החלפת במחזור הזה.</p>}
              </aside>
            )}
          </div>
          <p className="how">בקשת גיבוי נופלת כשמי שהיה אמור לצאת כבר הוחלף בבקשה קודמת. טרייד ישיר בין שני מנג&apos;רים לא מופיע כאן.</p>
        </>
      )}
    </>
  );
}

/** מתי הסבב רץ וכמה חילופים היו בו */
function Summary({ round: r }: { round: MoveRound }) {
  const done = r.claims.filter((c) => c.result === "done");
  const waivers = done.filter((c) => c.kind === "waiver").length;
  const free = done.length - waivers;
  const who = new Set(done.map((c) => c.entryId)).size;
  const asked = r.claims.some((c) => c.kind === "waiver");
  const kinds = !free ? ", כולם ב-waiver" : !waivers ? ", כולם של שחקנים פנויים" : `: ${waivers} ב-waiver ו-${free} של שחקנים פנויים`;
  return (
    <>
      <strong>מחזור {r.gw}.</strong>{" "}
      {r.waivers && (asked ? `סבב ה-waiver רץ ב${when(r.waivers)}.` : `מועד סבב ה-waiver היה ב${when(r.waivers)}, ולא פורסמו בו בקשות.`)}{" "}
      {done.length === 0 ? "אף אחד לא החליף שחקן."
        : done.length === 1 ? `חילוף אחד, ${waivers ? "ב-waiver" : "של שחקן פנוי"}.`
        : `${swaps(done.length)} אצל ${who === 1 ? "מנג'ר אחד" : `${who} מנג'רים`}${kinds}.`}
    </>
  );
}

/** קודם מה שבוצע, אחר כך מה שלא התקבל, ובקשות הגיבוי מקופלות */
function Claims({ claims, mine }: { claims: Claim[]; mine?: boolean }) {
  const spare = claims.filter((c) => c.result === "spare");
  const main = claims.filter((c) => c.result !== "spare").sort((a, b) => Number(b.result === "done") - Number(a.result === "done"));
  const outs = [...new Set(spare.map((c) => c.outId))];
  return (
    <>
      <ul className="claims">{main.map((c) => <Row key={c.id} c={c} mine={mine} />)}</ul>
      {spare.length > 0 && (
        <details>
          <summary>{spare.length === 1 ? "בקשת גיבוי אחת שלא נדרשה" : `${spare.length} בקשות גיבוי שלא נדרשו`}</summary>
          <ul className="claims">{outs.map((out) => (
            <li key={out}>
              <p>{spare.filter((c) => c.outId === out).map((c) => <Name key={c.id} id={c.inId} />)}</p>
              <small>במקום <Name id={out} /></small>
            </li>
          ))}</ul>
        </details>
      )}
    </>
  );
}

function Row({ c, mine }: { c: Claim; mine?: boolean }) {
  const before = useSettings((s) => s.movesBefore);
  const byMe = useLive((d) => c.takenBy !== null && !!d.managers[c.takenBy]?.isMe);
  if (c.result !== "done") {
    return (
      <li>
        <p><b><Name id={c.inId} /></b> לא התקבל{c.takenBy !== null && (byMe ? ", אתה לקחת קודם" : <>, <ManagerName entryId={c.takenBy} /> לקח קודם</>)}</p>
        <small>{mine ? "ביקשת" : "ביקש"} אותו במקום <Name id={c.outId} /></small>
      </li>
    );
  }
  return (
    <li>
      <p><b className="in"><Name id={c.inId} /></b> במקום <Name id={c.outId} /></p>
      <small>{c.kind === "waiver" ? "waiver" : `שחקן פנוי, ${when(c.at)}`}{before !== null && c.id > before && <em>חדש</em>}</small>
    </li>
  );
}

function Name({ id }: { id: number }) {
  const p = usePlayer(id);
  const openPlayer = useLeague((s) => s.openPlayer);
  return p ? <button onClick={() => openPlayer(id)}><PlayerName id={id} name={p.name} /></button> : <bdi>#{id}</bdi>;
}
