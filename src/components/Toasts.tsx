"use client";

import { useEffect } from "react";
import type { Change } from "@/lib/changes";
import { useLeague } from "@/stores/league-provider";

export function Toasts() {
  const toasts = useLeague((s) => s.toasts);
  const dismiss = useLeague((s) => s.dismissToast);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => <Toast key={t.id} change={t} onDone={dismiss} />)}
    </div>
  );
}

function Toast({ change: c, onDone }: { change: Change; onDone: (id: string) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onDone(c.id), 9000);
    return () => clearTimeout(t);
  }, [c.id, onDone]);
  return (
    <button className="toast" data-tone={c.tone} onClick={() => onDone(c.id)}>
      <strong>{c.text}</strong>
      <span>{c.detail}, {c.points} נקודות במחזור</span>
    </button>
  );
}
