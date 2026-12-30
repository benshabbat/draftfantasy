"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** בחירה אחת מתוך כמה כפתורים */
export function Segmented<T extends string | number | null>({ label, options, value, onChange }: {
  label: string; options: readonly { id: T; label: ReactNode }[]; value: T; onChange: (id: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => <button key={String(o.id)} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>)}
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
