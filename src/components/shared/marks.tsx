/** סימני שער ובישול. מצוירים במילוי ולא בקו, כדי שיהיו ברורים גם בגודל קטן על המגרש. */
export function Ball({ own = false }: { own?: boolean }) {
  return (
    <svg className="mark mark-ball" data-own={own || undefined} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10.6" />
      <path d="m12 7.6 4.2 3-1.6 5H9.4l-1.6-5z" />
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={`rotate(${a} 12 12)`}>
          <path d="M8.6 2.2 12 4.7l3.4-2.5a10.6 10.6 0 0 0-6.8 0z" />
          <path className="seam" d="M12 4.7v2.9" />
        </g>
      ))}
    </svg>
  );
}

export function Boot() {
  return (
    <svg className="mark mark-boot" viewBox="0 0 24 24" aria-hidden>
      <path d="M2 4.6c1.9 1.7 4.7 1.8 6.7.4l4.6 5.4c1.1 1.3 2.7 2 4.5 2.3 2.8.4 4.9 1.7 4.9 4v.6H3.6c-1.1 0-1.9-.7-2-1.8C1.3 12 1.5 8.3 2 4.6z" />
      <path className="sole" d="M2.6 18.4h20M5 18.6v2.2M9.3 18.6v2.2M16 18.6v2.2M20 18.6v2.2" />
      <path className="seam" d="m9.2 9.6 2-1.700M11.4 12.2l2-1.700" />
    </svg>
  );
}
