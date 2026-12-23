import Link from "next/link";
import { dateParts, formatIsoDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { StandingRow } from "@/lib/standings";
import type { Article, ClubEvent } from "@/lib/types";

/** Potongan-potongan visual khusus beranda. */

export function SectionHead({
  id, eyebrow, title, href, note, tone = "nobe",
}: {
  id: string; eyebrow: string; title: string; href?: string; note?: string; tone?: "nobe" | "ink";
}) {
  return (
    <div className="rise mx-auto mb-5 flex max-w-6xl items-end justify-between gap-4 px-4 sm:px-6">
      <div>
        <p className={`eyebrow ${tone === "nobe" ? "text-nobe" : "text-ink"}`}>{eyebrow}</p>
        <h2 id={id} className="mt-1 font-display text-4xl uppercase leading-none sm:text-5xl">{title}</h2>
        {note ? <p className="mt-2 text-sm font-semibold">{note}</p> : null}
      </div>
      {href ? <Link href={href} className="shrink-0 font-extrabold uppercase text-nobe hover:underline">Semua →</Link> : null}
    </div>
  );
}

/** Event terdekat, bentuknya tiket: flyer gede + sobekan tanggal. */
export function NextMatch({ event, label }: { event: ClubEvent | null; label: string }) {
  if (!event) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border-4 border-ink bg-ball p-8 text-center block-shadow">
          <h2 className="font-display text-3xl uppercase leading-none sm:text-5xl">Sesi berikutnya lagi diracik</h2>
          <p className="mt-3 font-semibold">Flyer-nya bakal nongol di sini begitu diumumin.</p>
        </div>
      </section>
    );
  }
  const d = dateParts(event.date);
  const open = event.status === "open";
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="next-title">
      <Link
        href={`/events/${event.slug}`}
        className="rise group grid overflow-hidden rounded-3xl border-4 border-ink bg-ink text-paper block-shadow transition-transform hover:-translate-y-1 md:grid-cols-[22rem_1fr]"
      >
        <div
          className="relative aspect-(--flyer) bg-nobe"
          style={{ "--flyer": event.flyerW && event.flyerH ? `${event.flyerW} / ${event.flyerH}` : "4 / 5" } as React.CSSProperties}
        >
          {event.flyerId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(event.flyerId)} alt={`Flyer ${event.title}`} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/brand/nobe-mascot.png" alt="" className="absolute inset-0 h-full w-full object-contain p-8" />
          )}
        </div>
        <div className="flex min-w-0 flex-col border-t-4 border-dashed border-paper/40 p-6 sm:p-8 md:border-l-4 md:border-t-0">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow text-ball">Next match</p>
            <span className="-rotate-3 rounded-full bg-ball px-4 py-1.5 font-display uppercase text-ink">{label}</span>
          </div>
          <h2 id="next-title" className="mt-4 break-words font-display text-3xl uppercase leading-[0.95] sm:text-5xl">{event.title}</h2>
          <div className="mt-6 flex items-center gap-5">
            <div className="shrink-0 rounded-2xl bg-ball px-4 py-3 text-center leading-none text-ink">
              <span className="block font-varsity text-5xl">{d.day}</span>
              <span className="text-sm font-extrabold tracking-widest">{d.month}</span>
            </div>
            <div className="min-w-0 font-semibold">
              <p className="text-lg">{d.weekday}{event.time ? `, ${event.time}` : ""}</p>
              <p className="text-paper/75">{event.location || "Lokasi menyusul"}</p>
              {event.quota ? <p className="text-paper/75">Kuota {event.quota} orang</p> : null}
            </div>
          </div>
          <span className="mt-8 block rounded-full bg-nobe px-6 py-4 text-center font-extrabold uppercase tracking-wide group-hover:bg-ball group-hover:text-ink md:mt-auto">
            {open ? "Ikut main →" : "Lihat detail →"}
          </span>
        </div>
      </Link>
    </section>
  );
}

export function FlyerCard({ event, past }: { event: ClubEvent; past: boolean }) {
  const d = dateParts(event.date);
  return (
    <Link href={`/events/${event.slug}`} className="block w-60 overflow-hidden rounded-3xl border-4 border-ink bg-paper transition-transform hover:-translate-y-1">
      <div className="relative aspect-[4/5] border-b-4 border-ink bg-nobe">
        {event.flyerId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(event.flyerId)} alt={`Flyer ${event.title}`} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/brand/nobe-mascot.png" alt="" loading="lazy" className="h-full w-full object-contain p-6" />
        )}
      </div>
      <div className="h-24 p-3">
        <p className="text-sm font-extrabold text-nobe-deep">{d.weekday}, {d.day} {d.month}{past ? " · Selesai" : ""}</p>
        <h3 className="mt-1 line-clamp-2 break-words font-display uppercase leading-tight">{event.title}</h3>
      </div>
    </Link>
  );
}

const STEPS = [
  { rank: 1, h: "h-28", cls: "bg-paper" }, // kiri: juara 2
  { rank: 0, h: "h-44", cls: "bg-ball" }, // tengah: juara 1
  { rank: 2, h: "h-20", cls: "bg-cream" }, // kanan: juara 3
];

/** Tiga besar dari klasemen terakhir. */
export function Podium({ article, rows }: { article: Article; rows: StandingRow[] }) {
  return (
    <section className="border-y-4 border-ink bg-nobe text-paper" aria-labelledby="podium-title">
      <div className="mx-auto grid max-w-6xl items-end gap-8 px-4 pt-14 sm:px-6 md:grid-cols-[1fr_1.3fr]">
        <div className="md:pb-14">
          <p className="eyebrow text-ball">Klasemen terakhir</p>
          <h2 id="podium-title" className="mt-2 font-display text-5xl uppercase leading-[0.9] sm:text-6xl">Naik podium</h2>
          <p className="mt-4 max-w-sm font-semibold">{article.title}</p>
          <Link href={`/articles/${article.slug}`} className="mt-6 inline-block rounded-full border-4 border-ink bg-paper px-6 py-3 font-extrabold uppercase text-ink block-shadow-sm">
            Klasemen lengkap →
          </Link>
        </div>
        <ol className="rise grid grid-cols-3 items-end gap-2 sm:gap-3">
          {STEPS.map(({ rank, h, cls }) => (
            <li key={rank} className="min-w-0 text-center">
              <p className="truncate font-display text-base uppercase sm:text-2xl">{rows[rank].name}</p>
              <p className="mb-2 text-sm font-bold">{rows[rank].points} poin</p>
              <div className={`grid ${h} place-items-center rounded-t-2xl border-4 border-b-0 border-ink font-varsity text-6xl text-ink ${cls}`}>
                <span className="sr-only">Juara </span>{rank + 1}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function StoryCard({ article }: { article: Article }) {
  return (
    <Link href={`/articles/${article.slug}`} className="relative block h-[24.9rem] w-[19rem] overflow-hidden rounded-3xl border-4 border-ink bg-nobe text-paper transition-transform hover:-translate-y-1 sm:w-[26rem]">
      {article.coverId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrl(article.coverId)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : null}
      <div className="absolute inset-x-0 bottom-0 border-t-4 border-ink bg-ink p-4">
        <p className="text-sm font-bold text-ball">{formatIsoDate(article.publishedAt)}</p>
        <h3 className="mt-1 line-clamp-2 font-display text-xl uppercase leading-tight">{article.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-paper/80">{article.excerpt}</p>
      </div>
    </Link>
  );
}
