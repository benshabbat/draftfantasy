"use client";

import { useState, type ReactNode } from "react";
import { signed } from "@/lib/format";
import { toneOf } from "@/lib/league/ownership";
import { eventPoints, extraAssists, isGoal } from "@/lib/match/timeline";
import type { Fixture, TimelineEvent, TimelineWho } from "@/lib/types";
import { useLeague, useLive, useMyDuel, useOwner, usePlayer } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { Ball, Boot, Card, Subs } from "@/components/shared/marks";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { Segmented } from "@/components/shared/ui";

const Who = ({ p }: { p: TimelineWho }) => <WhoName p={p} known={usePlayer(p.id)?.name} />;
const WhoName = ({ p, known }: { p: TimelineWho; known: string | undefined }) => (p.id !== null && known ? <PlayerName id={p.id} name={known} /> : <bdi className="named">{p.name}</bdi>);

/** האירוע במשפט אחד */
function Told({ e }: { e: TimelineEvent }): ReactNode {
  const who = <Who p={e.who} />;
  const other = e.other && <Who p={e.other} />;
  switch (e.kind) {
    case "goal": case "penalty":
      return <>{who} כבש{e.how && ` ${e.how}`}{other && <>. <Boot /> בישל {other}{e.otherHow && ` ${e.otherHow}`}</>}</>;
    case "own": return <>שער עצמי של {who}{e.how && `, ${e.how}`}</>;
    case "penMissed": return <>{who} החמיץ פנדל{other && <>. עצר {other}</>}</>;
    case "penGiven": return other ? <>{other} סחט פנדל. גרם לו {who}{e.how && `, ${e.how}`}</> : <>{who} גרם לפנדל{e.how && ` ${e.how}`}</>;
    case "yellow": return <>{who} קיבל צהוב</>;
    case "secondYellow": return <>{who} הורחק, צהוב שני</>;
    case "red": return <>{who} הורחק, כרטיס אדום</>;
    case "var":
      switch (e.call) {
        case "noGoal": return <>השער של {who} נפסל</>;
        case "noPenalty": return <>{who} נבדק לפנדל, ולא נפסק</>;
        case "penaltyOff": return <>בוטל הפנדל של {who}</>;
        case "noRed": return <>{who} נבדק לכרטיס אדום, ולא קיבל</>;
        case "red": return <>{who} קיבל אדום אחרי בדיקה</>;
        case "upgraded": return <>הכרטיס של {who} הוחמר</>;
        default: return <>החלטה לגבי {who}</>;
      }
    case "sub": return <>{who} נכנס במקום {other}</>;
  }
}

const BADGE: Record<TimelineEvent["kind"], ReactNode> = {
  goal: <Ball />, penalty: <Ball />, own: <Ball own />, penMissed: <Ball missed />, penGiven: <Icon name="penalties" />,
  yellow: <Card kind="yellow" />, secondYellow: <Card kind="second" />, red: <Card kind="red" />, sub: <Subs />, var: <b>VAR</b>,
};
const Badge = ({ kind }: { kind: TimelineEvent["kind"] }) => <span className="ev-badge" data-kind={kind} aria-hidden={kind !== "var" || undefined}>{BADGE[kind]}</span>;

const Minute = ({ e }: { e: TimelineEvent }) => <b className="num ev-min"><bdi dir="ltr">{e.minute}′</bdi></b>;
/** כמו בתוצאה שלמעלה: הבית מימין */
const ScoreAfter = ({ s }: { s: [number, number] }) => <span className="num ev-score" aria-label={`${s[0]} לבית, ${s[1]} לחוץ`}><b>{s[0]}</b>:<b>{s[1]}</b></span>;

/** שערים עם דקה, תיאור ומבשל. חילופים וכרטיסים בנפרד. */
export function MatchTimeline({ f, events }: { f: Fixture; events: TimelineEvent[] }) {
  const players = useLive((d) => d.players);
  const goals = events.filter((e) => isGoal(e.kind));
  const rest = events.filter((e) => !isGoal(e.kind));
  const extra = extraAssists(events, f.events.filter((e) => e.kind === "assist").flatMap((e) => players[e.playerId] ?? []));
  const subs = rest.filter((e) => e.kind === "sub").length;
  const missed = rest.filter((e) => e.kind === "penMissed").length;
  const given = rest.filter((e) => e.kind === "penGiven").length;
  const reviews = rest.filter((e) => e.kind === "var").length;
  const other = rest.length - subs - missed - given - reviews;
  return (
    <div className="told-match">
      {goals.length > 0 && (
        <ol className="ev-list" aria-label="שערים">
          {goals.map((e) => <li key={e.id}><Minute e={e} /><ScoreAfter s={e.score!} /><Crest team={e.side === "h" ? f.home : f.away} /><p><Told e={e} /></p></li>)}
        </ol>
      )}
      {extra.length > 0 && <p className="ev-extra">ב-FPL קיבלו בישול גם: {extra.map((id) => <PlayerName key={id} id={id} name={players[id]!.name} />)}</p>}
      {rest.length > 0 && (
        <details open={f.phase === "live"}>
          <summary>{[subs > 0 && (subs === 1 ? "חילוף אחד" : `${subs} חילופים`), other > 0 && (other === 1 ? "כרטיס אחד" : `${other} כרטיסים`), given > 0 && (given === 1 ? "פנדל אחד" : `${given} פנדלים`), missed > 0 && (missed === 1 ? "פנדל שהוחמץ" : `${missed} פנדלים שהוחמצו`), reviews > 0 && (reviews === 1 ? "החלטת VAR אחת" : `${reviews} החלטות VAR`)].filter(Boolean).join(", ")}</summary>
          <ol className="ev-list">
            {rest.map((e) => <li key={e.id}><Minute e={e} /><Badge kind={e.kind} /><Crest team={e.side === "h" ? f.home : f.away} /><p><Told e={e} /></p></li>)}
          </ol>
        </details>
      )}
    </div>
  );
}

type Scope = "all" | "league" | "duel";
const STEP = 8;

/** כל מה שקורה בכל המגרשים, החדש ראשון, ומה זה שווה למי */
export function LiveFeed({ start = "all", step = STEP }: { start?: Scope; step?: number }) {
  const fixtures = useLive((d) => d.fixtures);
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const rival = useMyDuel()?.b.entryId;
  const timelines = useLeague((s) => s.timelines);
  const [scope, setScope] = useState<Scope>(start);
  const [shown, setShown] = useState(step);

  const wanted = (e: TimelineEvent) => scope === "all" || [e.who, e.other].some((w) => {
    const owner = w && w.id !== null ? players[w.id]?.ownerId : null;
    if (!owner) return false;
    return scope === "league" || ["mine", "rival"].includes(toneOf(owner, managers, rival));
  });
  const list = fixtures.flatMap((f) => (timelines[f.id] ?? []).map((e, i) => ({ f, e, i })))
    .filter(({ e }) => wanted(e))
    .sort((a, b) => b.e.at.localeCompare(a.e.at) || b.i - a.i);

  return (
    <>
      <Segmented<Scope> label="אילו אירועים" value={scope} onChange={(s) => { setScope(s); setShown(step); }}
        options={[{ id: "all", label: "הכול" }, { id: "league", label: "הליגה שלנו" }, { id: "duel", label: "העימות שלי" }]} />
      {!list.length && <p className="empty">שערים, בישולים, כרטיסים וחילופים יופיעו כאן ברגע שהם קורים.</p>}
      <ol className="live-feed" aria-live="polite">{list.slice(0, shown).map(({ f, e }) => <FeedRow key={`${f.id}-${e.id}`} f={f} e={e} />)}</ol>
      {list.length > shown && <button className="ghost" onClick={() => setShown((n) => n + step)}>עוד אירועים</button>}
    </>
  );
}

function FeedRow({ f, e }: { f: Fixture; e: TimelineEvent }) {
  const openPlayer = useLeague((s) => s.openPlayer);
  const id = e.who.id;
  return (
    <li data-kind={e.kind}>
      <button onClick={() => id !== null && openPlayer(id)} disabled={id === null}>
        <Badge kind={e.kind} />
        <span className="ev-body">
          <small className="ev-where"><Minute e={e} /><Crest team={f.home} /><bdi>{f.home}</bdi>{e.score ? <ScoreAfter s={e.score} /> : "–"}<bdi>{f.away}</bdi><Crest team={f.away} /></small>
          <span className="ev-text"><Told e={e} /></span>
          <span className="ev-impact"><Impact e={e} role="who" done={f.phase === "done"} /><Impact e={e} role="other" done={f.phase === "done"} /></span>
        </span>
      </button>
    </li>
  );
}

/** מה האירוע שווה למי שמחזיק בשחקן. שחקן פנוי לא מוצג. */
function Impact({ e, role, done }: { e: TimelineEvent; role: "who" | "other"; done: boolean }) {
  const p = usePlayer(e[role]?.id ?? null);
  const { owner, tone } = useOwner(p?.ownerId);
  if (!p || !owner) return null;
  // לפעמים FPL לא מאשר בישול ש-ESPN נתן
  const denied = role === "other" && e.kind === "goal" && done && p.assists === 0;
  const n = denied ? 0 : eventPoints(e.kind, role, p.type);
  return (
    <span className="impact" data-tone={tone}>
      {n !== 0 && <b className="num" dir="ltr">{signed(n)}</b>}<bdi>{p.name}</bdi> <span>{owner.isMe ? "שלי" : <>של <bdi>{owner.manager}</bdi></>}</span>{denied && " (בלי נקודות בישול ב-FPL)"}
    </span>
  );
}
