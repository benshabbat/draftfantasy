"use client";

import { useEffect } from "react";
import type { Change } from "@/lib/changes";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { Shirt } from "./Shirt";

export function Toasts() {
  const toasts = useLeague((s) => s.toasts);
  return <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <Toast key={t.id} change={t} />)}</div>;
}

function Toast({ change: c }: { change: Change }) {
  const p = usePlayer(c.playerId);
  const dismiss = useLeague((s) => s.dismissToast);
  const openPlayer = useLeague((s) => s.openPlayer);
  useEffect(() => {
    const t = setTimeout(() => dismiss(c.id), 9000);
    return () => clearTimeout(t);
  }, [c.id, dismiss]);
  return (
    <button className="toast" data-tone={c.tone} onClick={() => { dismiss(c.id); openPlayer(c.playerId); }}>
      {p && <Shirt team={p.team} type={p.type} />}
      <span><strong>{c.text}</strong><small>{c.detail}</small></span>
      <b className="num">{c.points}</b>
    </button>
  );
}
