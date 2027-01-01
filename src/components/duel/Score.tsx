"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useRef, type ReactNode } from "react";
import { signed } from "@/lib/format";
import { effectiveXI } from "@/lib/league/autosub";
import { myDuel, type SideTone } from "@/lib/league/duel";
import { UNTIL } from "@/lib/league/round";
import type { Duel, Side } from "@/lib/types";
import { useBetween, useLeague, useLive, useNextStop } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";

/** הלוח שלפני היציעים: שני הצדדים, וביניהם התוצאה או הזמן שנשאר. tracked: כשהוא יוצא מהמסך, הכותרת מציגה אותו בקטן במקומו. */
export function Scoreboard({ mine, rival, tracked, children, below }: { mine: ReactNode; rival: ReactNode; tracked: boolean; children: ReactNode; below?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const setVisible = useLeague((s) => s.setScoreVisible);
  useEffect(() => {
    const el = ref.current;
    if (!el || !tracked) return;
    let io: IntersectionObserver | undefined;
    // גובה הכותרת משתנה כשמסובבים את הטלפון, ובטלפון שוכב אין כותרת למעלה
    const watch = () => {
      const root = getComputedStyle(document.documentElement);
      const top = parseFloat(root.getPropertyValue("--top")) * parseFloat(root.fontSize);
      io?.disconnect();
      io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { rootMargin: `-${top}px 0px 0px` });
      io.observe(el);
    };
    watch();
    addEventListener("resize", watch);
    return () => { removeEventListener("resize", watch); io?.disconnect(); setVisible(false); };
  }, [tracked, setVisible]);

  return <div className="scoreline" ref={ref}>{mine}{children}{rival}{below}</div>;
}

export function Scoreline({ duel }: { duel: Duel }) {
  const { a, b } = duel;
  // בין מחזורים הכותרת כבר מציגה את המחזור הבא, גם כשהעימות הישן על המסך
  const between = useBetween() !== null;
  return (
    <Scoreboard tracked={a.isMe && !between} mine={<TeamHead side={a} tone="mine"><Progress side={a} /></TeamHead>} rival={<TeamHead side={b} tone="rival"><Progress side={b} /></TeamHead>}>
      <div className="score" role="img" aria-label={`${a.manager} ${a.projected}, ${b.manager} ${b.projected}`}>
        <span data-side="mine"><NumberFlow value={a.projected} /></span>
        <i aria-hidden>:</i>
        <span data-side="rival"><NumberFlow value={b.projected} /></span>
      </div>
    </Scoreboard>
  );
}

export const TeamHead = ({ side, tone, children }: { side: Pick<Side, "entryId" | "team">; tone: SideTone; children?: ReactNode }) => (
  <div className="team-head" data-side={tone}>
    <h2><ManagerName entryId={side.entryId} /></h2>
    <p dir="auto">{side.team}</p>
    {children}
  </div>
);

/** 11 מקטעים, אחד לכל שחקן: סיים, משחק, עוד לא התחיל */
function Progress({ side }: { side: Side }) {
  const players = useLive((d) => d.players);
  const order = { done: 0, live: 1, pre: 2, none: 0 } as const;
  const phases = effectiveXI(side.slots).map((s) => players[s.id]?.phase ?? "none").sort((x, y) => order[x] - order[y]);
  return <div className="progress" aria-hidden>{phases.map((p, i) => <i key={i} data-phase={p === "none" ? "done" : p} />)}</div>;
}

/** שלטי ה-LED בצד המגרש: כמה שחקנים נשארו לכל צד */
export function Boards({ duel }: { duel: Duel }) {
  const line = (side: Side) => {
    const subs = side.projected - side.score;
    const left = side.playing || side.toPlay
      ? [side.playing && `${side.playing} במשחק`, side.toPlay && `${side.toPlay} עוד לא התחילו`].filter(Boolean).join(", ")
      : "כולם סיימו";
    return <>{left}{subs !== 0 && <>, כולל <bdi>{signed(subs)}</bdi> מהספסל</>}</>;
  };
  return <div className="boards"><span data-side="mine">{line(duel.a)}</span><span data-side="rival">{line(duel.b)}</span></div>;
}

/** תוצאה בשורה אחת: בכותרת העליונה, ובמסך הבית אחרי שהמחזור נסגר */
export const SmallScore = ({ duel: { a, b } }: { duel: Duel }) => (
  <><b data-side="mine">{a.projected}</b><i>:</i><b data-side="rival">{b.projected}</b><small>מול <bdi>{b.manager}</bdi></small></>
);

/** הלוח הקטן בכותרת העליונה: התוצאה, ובין מחזורים כמה זמן נשאר */
export function Mini() {
  const duel = useLeague((s) => myDuel(s.data));
  const between = useBetween() !== null;
  return between ? <MiniLeft /> : duel && <MiniBox><SmallScore duel={duel} /></MiniBox>;
}

function MiniLeft() {
  const stop = useNextStop();
  if (!stop) return null;
  const [{ n, unit }] = stop.left;
  return <MiniBox><b>{n}</b><span>{unit} {UNTIL[stop.kind]}</span></MiniBox>;
}

function MiniBox({ children }: { children: ReactNode }) {
  const hidden = useLeague((s) => s.scoreVisible);
  return <span className="mini" data-hidden={hidden || undefined} aria-hidden={hidden}>{children}</span>;
}
