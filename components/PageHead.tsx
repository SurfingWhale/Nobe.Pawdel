export default function PageHead({ eyebrow, title, note, art }: { eyebrow: string; title: string; note: string; art?: string }) {
  return (
    <section className="border-b border-ink/15 bg-nobe text-paper">
      <div className="mx-auto max-w-6xl relative px-4 py-7 sm:px-6 sm:py-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {art ? <img src={art} alt="" className="absolute bottom-0 right-4 h-28 w-auto sm:right-6 sm:h-56" /> : null}
        <p className="eyebrow text-ball">{eyebrow}</p>
        <h1 className="loud mt-2 text-3xl sm:text-7xl"><span className="hero-word" style={{ "--i": 0 } as React.CSSProperties}>{title}</span></h1>
        <p className={`mt-3 max-w-xl text-sm font-semibold text-paper/85 sm:mt-4 sm:text-base ${art ? "pr-28 sm:pr-0" : ""}`}>{note}</p>
      </div>
      <div className="varsity-stripes h-4 border-t border-ink/15" aria-hidden />
    </section>
  );
}
