"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useRef } from "react";
import { signed } from "@/lib/format";
import { effectiveXI } from "@/lib/league/autosub";
import { myDuel, type SideTone } from "@/lib/league/duel";
import type { Duel, Side } from "@/lib/types";
import { useLeague, useLive } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";

export function Scoreline({ duel }: { duel: Duel }) {
  const { a, b } = duel;
  const ref = useRef<HTMLDivElement>(null);
  const setVisible = useLeague((s) => s.setScoreVisible);
  const tracked = a.isMe;

  // כשהתוצאה הגדולה יוצאת מהמסך, הכותרת מציגה תוצאה קטנה במקומה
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

  return (
    <div className="scoreline" ref={ref}>
      <TeamHead side={a} tone="mine" />
      <div className="score" role="img" aria-label={`${a.manager} ${a.projected}, ${b.manager} ${b.projected}`}>
        <span data-side="mine"><NumberFlow value={a.projected} /></span>
        <i aria-hidden>:</i>
        <span data-side="rival"><NumberFlow value={b.projected} /></span>
      </div>
      <TeamHead side={b} tone="rival" />
    </div>
  );
}

function TeamHead({ side, tone }: { side: Side; tone: SideTone }) {
  const players = useLive((d) => d.players);
  const order = { done: 0, live: 1, pre: 2, none: 0 } as const;
  const phases = effectiveXI(side.slots).map((s) => players[s.id]?.phase ?? "none").sort((x, y) => order[x] - order[y]);
  return (
    <div className="team-head" data-side={tone}>
      <h2><ManagerName entryId={side.entryId} /></h2>
      <p dir="auto">{side.team}</p>
      {/* 11 מקטעים, אחד לכל שחקן: סיים, משחק, עוד לא התחיל */}
      <div className="progress" aria-hidden>{phases.map((p, i) => <i key={i} data-phase={p === "none" ? "done" : p} />)}</div>
    </div>
  );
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

/** התוצאה הקטנה בכותרת העליונה */
export function MiniScore() {
  const duel = useLeague((s) => myDuel(s.data));
  const hidden = useLeague((s) => s.scoreVisible);
  if (!duel) return null;
  return (
    <span className="mini" data-hidden={hidden || undefined} aria-hidden={hidden}>
      <b data-side="mine">{duel.a.projected}</b><i>:</i><b data-side="rival">{duel.b.projected}</b>
      <small>מול <bdi>{duel.b.manager}</bdi></small>
    </span>
  );
}
