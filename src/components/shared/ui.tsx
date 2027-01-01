"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { Joined } from "./text";

/** count: כמה יש בבחירה הזאת. apart: מכאן מתחילות אפשרויות מסוג אחר. */
export interface Option<T> { id: T; label: ReactNode; count?: number; apart?: boolean }

/** בחירה אחת מתוך כמה כפתורים. chips: בחירה משנית עם הרבה אפשרויות. כל אחת היא גלולה נפרדת, אז הן יכולות לרדת שורה. */
export function Segmented<T extends string | number | null>({ label, options, value, onChange, chips }: {
  label: string; options: readonly Option<T>[]; value: T; onChange: (id: T) => void; chips?: boolean;
}) {
  return (
    <div className={chips ? "segmented chips" : "segmented"} role="group" aria-label={label}>
      {options.map((o) => <button key={String(o.id)} aria-pressed={value === o.id} data-apart={o.apart || undefined} onClick={(e) => { onChange(o.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}>{o.label}{o.count !== undefined && <> <small>{o.count}</small></>}</button>)}
    </div>
  );
}

/** מה נבחר בסינון, כשזה לא "הכול" */
export const chosen = <T,>(options: readonly Option<T>[], value: T) => options.filter((o) => o.id === value && o.id !== "all").map((o) => o.label);

/** כמה סינונים יחד. בטלפון הם מתקפלים לשורה אחת: כפתור שפותח אותם, מה שנבחר (picked) וניקוי. במסך רחב תמיד רואים את כולם. */
export function Filters({ picked, onClear, children }: { picked: ReactNode[]; onClear: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="filters" data-open={open || undefined}>
      <div className="filters-bar">
        <button className="ghost" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="filter" />סינון</button>
        {picked.length > 0 && <><b><Joined list={picked} /></b><button className="link" onClick={onClear}>ניקוי</button></>}
      </div>
      {children}
    </div>
  );
}

/** התצוגות של עמוד. narrow: מה שבמסך רחב תמיד מוצג בצד, ובמסך צר הוא תצוגה משלו. children: תוכן למסך צר בלבד. */
export function ViewTabs<T extends string>({ options, narrow, value, onChange, children }: {
  options: Option<T>[]; narrow: Option<T>; value: T; onChange: (id: T) => void; children?: ReactNode;
}) {
  return (
    <>
      <div className="narrow-only"><Segmented label="תצוגה" options={[...options, narrow]} value={value} onChange={onChange} />{children}</div>
      <div className="wide-only"><Segmented label="תצוגה" options={options} value={value === narrow.id ? options[0]!.id : value} onChange={onChange} /></div>
    </>
  );
}

/** כרטיס עם כותרת. className: הכללים המיוחדים של המסך, מעל המראה המשותף. */
export const Panel = ({ title, as: Tag = "section", className, children }: { title: ReactNode; as?: "section" | "aside"; className?: string; children: ReactNode }) => (
  <Tag className={className ? `panel ${className}` : "panel"}><h2>{title}</h2>{children}</Tag>
);

export const IconButton = ({ icon, label, filled, ...rest }: ComponentProps<"button"> & { icon: IconName; label: string; filled?: boolean }) => (
  <button className="icon-btn" aria-label={label} {...rest}><Icon name={icon} filled={filled} /></button>
);
export const CloseButton = ({ onClick, autoFocus = true }: { onClick: () => void; autoFocus?: boolean }) => (
  <IconButton icon="close" label="סגירה" onClick={onClick} autoFocus={autoFocus} />
);

export const Check = ({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) => (
  <label className="check"><input type="checkbox" checked={checked} onChange={onChange} />{children}</label>
);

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
