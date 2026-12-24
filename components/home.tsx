import Link from "next/link";
import { Fragment } from "react";
import { dateParts, formatIsoDate } from "@/lib/format";
import { articleImage } from "@/lib/markdown";
import { mediaUrl, pic } from "@/lib/media";
import type { StandingRow } from "@/lib/standings";
import type { SeasonRow } from "@/lib/season";
import type { Article, ClubEvent } from "@/lib/types";

/** Judul gede. Katanya naik satu-satu pas keliatan (lihat Reveal). */
export function Loud({ text }: { text: string }) {
  return text.split(" ").map((w, i) => (
    <Fragment key={i}>{i ? " " : ""}<span className="word"><span style={{ "--i": i } as React.CSSProperties}>{w}</span></span></Fragment>
  ));
}

/**
 * Potongan visual khusus beranda. Aturannya: foto tanpa bingkai, teks langsung
 * di bawahnya, tanpa kotak di dalam kotak. Latarnya putih, warna blok cuma di papan skor.
 */

export function SectionHead({ id, title, note, href }: { id: string; title: string; note?: string; href?: string }) {
  return (
    <div data-rise className="mx-auto mb-4 flex max-w-6xl items-end justify-between gap-4 px-4 sm:mb-6 sm:px-6">
      <div>
        <h2 id={id} className="loud text-2xl sm:text-4xl"><Loud text={title} /></h2>
        {note ? <p className="mt-2 text-sm text-muted sm:text-lg">{note}</p> : null}
      </div>
      {href ? <Link href={href} className="grid min-h-11 shrink-0 items-end text-sm font-bold text-nobe-deep hover:underline" aria-label={`Semua ${title}`}>Semua</Link> : null}
    </div>
  );
}

function Joined({ people, quota }: { people: { name: string; photo: string }[]; quota: number }) {
  if (!people.length) return <p className="text-sm text-muted">Belum ada yang daftar. Jadi yang pertama.</p>;
  return (
    <div className="flex items-center gap-3">
      <div className="flex -space-x-2" aria-hidden>
        {people.slice(0, 5).map((p, i) =>
          p.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={p.photo} alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-full bg-cream object-cover ring-2 ring-paper" />
          ) : (
            <span key={i} className="grid h-9 w-9 place-items-center rounded-full bg-nobe text-sm font-bold uppercase text-paper ring-2 ring-paper">{p.name.slice(0, 1)}</span>
          ),
        )}
      </div>
      <p className="text-sm font-semibold">{people.length}{quota ? ` dari ${quota}` : ""} orang udah ikut</p>
    </div>
  );
}

/** Info event utama. Poster dan judul gedenya ada di banner, di sini tinggal aksinya. */
export function NextMatch({ event, label, joined }: { event: ClubEvent | null; label: string; joined: { name: string; photo: string }[] }) {
  if (!event) {
    return (
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        <h2 data-cta className="text-xl font-bold sm:text-2xl">Jadwal berikutnya belum keluar</h2>
        <p className="mt-1 text-muted">Istirahatin dulu pergelangannya. Begitu ada, muncul di sini.</p>
      </section>
    );
  }
  const d = dateParts(event.date);
  const open = event.status === "open";
  return (
    <section className="mx-auto grid max-w-6xl gap-3 px-4 pt-4 sm:gap-4 sm:px-6 sm:pt-10 md:grid-cols-[1fr_auto] md:items-center" aria-labelledby="next-title">
      <div className="min-w-0">
        <p data-cta className="loud text-xl sm:text-3xl">{label}{event.time ? `, ${event.time}` : ""}</p>
        <h2 id="next-title" className="sr-only">{event.title}</h2>
        <p className="mt-1 text-sm text-muted sm:text-base">
          {d.weekday}, {Number(d.day)} {d.month.charAt(0) + d.month.slice(1).toLowerCase()} di {event.location || "lokasi menyusul"}
        </p>
        <div className="mt-3"><Joined people={joined} quota={event.quota} /></div>
      </div>
      <Link href={`/events/${event.slug}#ikut`} data-cta className="press grid min-h-12 place-items-center rounded-full border-2 border-ink bg-ball px-10 font-extrabold text-ink">
        {open ? "Ikut main" : "Lihat detail"}
      </Link>
    </section>
  );
}

const cover = "shimmer block w-full rounded-lg bg-cream object-cover";

export function FlyerCard({ event, past }: { event: ClubEvent; past: boolean }) {
  const d = dateParts(event.date);
  return (
    <Link href={`/events/${event.slug}`} className="press block w-40 sm:w-56">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...pic(event.flyerId ? mediaUrl(event.flyerId) : "/brand/nobe-mascot.png", "(min-width: 40rem) 14rem, 10rem")} alt={`Flyer ${event.title}`} loading="lazy" className={`${cover} aspect-[4/5] ${past ? "opacity-60 grayscale" : ""}`} />
      <h3 className="mt-3 line-clamp-2 break-words font-bold leading-snug">{event.title}</h3>
      <p className="mt-0.5 text-sm text-muted">{Number(d.day)} {d.month.charAt(0) + d.month.slice(1).toLowerCase()}{past ? ", selesai" : ""}</p>
    </Link>
  );
}

/** Foto di atas, judul di bawahnya. Tanpa foto: si kucing. */
export function StoryCard({ article }: { article: Article }) {
  const img = articleImage(article);
  return (
    <Link href={`/articles/${article.slug}`} className="press block w-60 sm:w-80">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...pic(img ? mediaUrl(img) : "/brand/nobe-mascot.png", "(min-width: 40rem) 20rem, 13rem")} alt="" loading="lazy" className={`aspect-[4/3] w-full rounded-lg ${img ? "shimmer bg-cream object-cover" : "bg-nobe object-contain"}`} />
      <h3 className="mt-3 title line-clamp-3 break-words text-lg sm:text-xl">{article.title}</h3>
      <p className="mt-1 text-sm text-muted">{formatIsoDate(article.publishedAt)}</p>
    </Link>
  );
}

/** Papan skor dari klasemen terakhir. Yang ngumpet gak ada: selebihnya di ceritanya. */
export function Scoreboard({ article, rows, leader }: { article: Article; rows: StandingRow[]; leader?: SeasonRow }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 sm:px-6" aria-labelledby="podium-title">
      <Link href={`/articles/${article.slug}`} className="press block overflow-hidden rounded-xl border-2 border-ink bg-nobe text-paper md:grid md:grid-cols-[1fr_1.4fr]">
        <div className="relative p-5 pr-28 sm:p-8 sm:pr-40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/piala.svg" alt="" width={260} height={280} loading="lazy" data-rise="diri" className="pop absolute -bottom-1 right-4 h-24 w-auto md:h-36 md:bottom-6 md:right-6" />
          <h2 id="podium-title" className="loud text-2xl sm:text-4xl">Klasemen terakhir</h2>
          <p className="mt-2 text-sm font-semibold sm:text-base">{article.title.replace(/^Recap /, "")}</p>
          <p className="mt-4 hidden font-bold text-ball underline underline-offset-4 md:block">Lihat lengkapnya</p>
        </div>
        <ol data-rise="isi" className="border-t-2 border-ink bg-paper text-ink md:border-l-2 md:border-t-0">
          {rows.map((r, i) => (
            <li key={r.name + i} className={`grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-2 px-5 py-3 sm:px-8 sm:py-4 ${i ? "border-t border-ink/20" : "bg-ball"}`}>
              <span className="font-varsity text-2xl leading-none sm:text-4xl"><span className="sr-only">Juara </span>{i + 1}</span>
              <span className="truncate text-lg font-bold sm:text-2xl">{r.name}</span>
              <span className="font-varsity text-2xl leading-none sm:text-4xl">{r.points}<span className="sr-only"> poin</span></span>
            </li>
          ))}
        </ol>
        <p className="border-t-2 border-ink bg-paper px-5 py-3 text-sm font-bold text-nobe-deep md:hidden">Lihat lengkapnya</p>
      </Link>
      {leader ? (
        <Link href="/klasemen" className="press mt-3 flex min-h-12 items-center justify-between gap-4 text-sm font-bold sm:text-lg">
          <span>Musim ini {leader.name} mimpin, {leader.points} poin</span>
          <span className="shrink-0 text-nobe-deep underline underline-offset-4">Klasemen musim</span>
        </Link>
      ) : null}
    </section>
  );
}
