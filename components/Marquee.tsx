const WORDS = [
  "Now Begin Padel",
  "Pawdel Club",
  "Main Bareng",
  "Naik Level",
  "Nongkrong Club",
  "Est. 2026",
];

export default function Marquee({ tone = "ink" }: { tone?: "ink" | "ball" }) {
  const cls =
    tone === "ink" ? "bg-ink text-paper" : "bg-ball text-ink border-y-4 border-ink";
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {WORDS.map((w) => (
        <span key={w} className="flex items-center">
          <span className="px-6 font-display text-xl uppercase sm:text-2xl">{w}</span>
          <span className={tone === "ink" ? "text-ball" : "text-nobe"}>✦</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className={`overflow-hidden py-3 ${cls}`}>
      <div className="flex w-max animate-marquee">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
