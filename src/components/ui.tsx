"use client";

import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { signed } from "@/lib/format";
import type { Source } from "@/lib/transfers";

/** בחירה אחת מתוך כמה כפתורים */
export function Segmented<T extends string | number | null>({ label, options, value, onChange }: {
  label: string; options: readonly { id: T; label: ReactNode }[]; value: T; onChange: (id: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => <button key={String(o.id)} aria-pressed={value === o.id} onClick={(e) => { onChange(o.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}>{o.label}</button>)}
    </div>
  );
}

/** חלון שנפתח ונסגר לפי open. נסגר גם ב-Esc ובלחיצה מחוץ לתוכן. */
export function Modal({ open, onClose, className, label, children }: {
  open: boolean; onClose: () => void; className: string; label: string | undefined; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={className} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()} aria-label={label}>
      {children}
    </dialog>
  );
}

/** טקסט ביניים: טוען, או תקלה עם ניסיון חוזר */
export function Pending({ error, loading, failed, retry }: { error: boolean; loading: string; failed: string; retry?: () => void }) {
  return <p className="empty">{error ? <>{failed} {retry && <button className="link" onClick={retry}>לנסות שוב</button>}</> : loading}</p>;
}

/** שורות של טקסט ונקודות, עם סימן */
export function Lines({ items, label }: { items: { key: string; text: ReactNode; points: number }[]; label: string }) {
  if (!items.length) return null;
  return (
    <dl className="lines" aria-label={label}>
      {items.map((x) => <div key={x.key}><dt>{x.text}</dt><dd dir="ltr" data-down={x.points < 0 || undefined}>{signed(x.points)}</dd></div>)}
    </dl>
  );
}

/** קישורים למקורות, מופרדים בפסיק */
export function Sources({ list }: { list: Source[] }) {
  return list.map((s, i) => <Fragment key={s.url}>{i > 0 && ", "}<a href={s.url} target="_blank" rel="noreferrer"><bdi>{s.name}</bdi></a></Fragment>);
}
