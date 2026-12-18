/** Jurnal uslubidagi bo‘lim sarlavhasi: tartib raqami, katta sarlavha va chiziq. */
export function SectionHead({ n, title, aside, id }: { n: number; title: string; aside?: string; id?: string }) {
  return (
    <div className="sec-head">
      <span className="idx mono" aria-hidden>{String(n).padStart(2, '0')}</span>
      <h2 id={id}>{title}</h2>
      {aside && <span className="sec-aside mono" aria-hidden>{aside}</span>}
    </div>
  )
}
