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

/** נעל בתוך עיגול, באותו גודל ומשקל כמו הכדור, כדי שתיראה גם על רקע כהה */
export function Boot() {
  return (
    <svg className="mark mark-boot" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10.6" />
      <path d="M4.6 6.2h4.6c.5 2.4 2 3.9 4.3 4.5l3 .7c2 .5 3.3 1.6 3.3 3.3H4.2c0-2.8.7-5.3.4-8.5z" />
      <path d="M4.2 15.5h15.6v.4c0 .5-.4.9-.9.9h-.3v1.4h-1.9v-1.4h-1.1v1.4h-1.9v-1.4h-3.2v1.4H8.6v-1.4H7.3v1.4H5.4v-1.4h-.3c-.5 0-.9-.4-.9-.9z" />
      <path className="lace" d="m9.7 9.7 1.5-1.3M11.7 11.5l1.2-1.6" />
    </svg>
  );
}
