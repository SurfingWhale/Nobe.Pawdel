export default function PageHead({ eyebrow, title, note }: { eyebrow: string; title: string; note: string }) {
  return (
    <section className="border-b-4 border-ink bg-nobe text-paper">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="eyebrow text-ball">{eyebrow}</p>
        <h1 className="mt-2 font-display text-6xl uppercase leading-none sm:text-8xl">{title}</h1>
        <p className="mt-4 max-w-xl font-semibold text-paper/85">{note}</p>
      </div>
      <div className="varsity-stripes h-4 border-t-4 border-ink" aria-hidden />
    </section>
  );
}
