"use client";

import { useEffect } from "react";
import { changeTitle, type Change } from "@/lib/league/changes";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";

export function Toasts() {
  const toasts = useLeague((s) => s.toasts);
  return <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <Toast key={t.id} change={t} />)}</div>;
}

function Toast({ change: c }: { change: Change }) {
  const p = usePlayer(c.playerId);
  const dismiss = useLeague((s) => s.dismissToast);
  useEffect(() => {
    const t = setTimeout(() => dismiss(c.id), 9000);
    return () => clearTimeout(t);
  }, [c.id, dismiss]);
  return (
    <PlayerButton id={c.playerId} className="toast" data-tone={c.tone} onClick={() => dismiss(c.id)}>
      {p && <PlayerIcon player={p} />}
      <span><strong>{changeTitle(c)}</strong><small>{p && <PosTag type={p.type} id={p.id} />} {c.detail}</small></span>
      {c.points !== null && <b className="num">{c.points}</b>}
    </PlayerButton>
  );
}
