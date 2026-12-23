export default function PageHead({ eyebrow, title, note }: { eyebrow: string; title: string; note: string }) {
  return (
    <section className="border-b border-ink/15 bg-nobe text-paper">
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-12">
        <p className="eyebrow text-ball">{eyebrow}</p>
        <h1 className="mt-2 font-display text-4xl uppercase leading-none sm:text-8xl">{title}</h1>
        <p className="mt-3 max-w-xl text-sm font-semibold text-paper/85 sm:mt-4 sm:text-base">{note}</p>
      </div>
      <div className="varsity-stripes h-4 border-t border-ink/15" aria-hidden />
    </section>
  );
}
