import Link from "next/link";
import { Fragment } from "react";
import { dateParts, formatIsoDate } from "@/lib/format";
import { articleImage } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import type { StandingRow } from "@/lib/standings";
import type { Article, ClubEvent } from "@/lib/types";

/** Judul gede. *kata* = distabilo. Katanya naik satu-satu pas keliatan (lihat Reveal). */
export function Loud({ text }: { text: string }) {
  return text.split(" ").map((w, i) => {
    const hot = w.startsWith("*");
    return (
      <Fragment key={i}>{i ? " " : ""}<span className="word"><span style={{ "--i": i } as React.CSSProperties} className={hot ? "mark" : ""}>{hot ? w.slice(1, -1) : w}</span></span></Fragment>
    );
  });
}

/**
 * Potongan visual khusus beranda. Aturannya: foto tanpa bingkai, teks langsung
 * di bawahnya, tanpa kotak di dalam kotak. Warna blok cuma dipakai di podium.
 */

export function SectionHead({ id, title, note, href, dark = false }: { id: string; title: string; note?: string; href?: string; dark?: boolean }) {
  return (
    <div data-rise className="mx-auto mb-4 flex max-w-6xl items-end justify-between gap-4 px-4 sm:mb-6 sm:px-6">
      <div>
        <h2 id={id} className="loud text-[1.7rem] sm:text-5xl"><Loud text={title} /></h2>
        {note ? <p className={`mt-2 text-sm sm:text-lg ${dark ? "text-paper/80" : "text-muted"}`}>{note}</p> : null}
      </div>
      {href ? <Link href={href} className={`grid min-h-11 shrink-0 items-end text-sm font-bold hover:underline ${dark ? "text-ball" : "text-nobe-deep"}`} aria-label={`Semua ${title.replaceAll("*", "")}`}>Semua</Link> : null}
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
        <h2 data-cta className="loud text-2xl sm:text-4xl">Jadwal berikutnya lagi diracik</h2>
        <p className="mt-1 text-muted">Istirahatin dulu pergelangannya.</p>
      </section>
    );
  }
  const d = dateParts(event.date);
  const open = event.status === "open";
  return (
    <section className="mx-auto grid max-w-6xl gap-3 px-4 pt-4 sm:gap-4 sm:px-6 sm:pt-10 md:grid-cols-[1fr_auto] md:items-center" aria-labelledby="next-title">
      <div className="min-w-0">
        <p data-cta className="loud text-2xl sm:text-4xl">{label}{event.time ? `, ${event.time}` : ""}</p>
        <h2 id="next-title" className="sr-only">{event.title}</h2>
        <p className="mt-1 text-sm text-muted sm:text-base">
          {d.weekday}, {Number(d.day)} {d.month.charAt(0) + d.month.slice(1).toLowerCase()} di {event.location || "lokasi menyusul"}
        </p>
        <div className="mt-3"><Joined people={joined} quota={event.quota} /></div>
      </div>
      <Link href={`/events/${event.slug}#ikut`} data-cta className="press grid min-h-12 place-items-center rounded-full bg-nobe px-10 font-bold text-paper hover:bg-nobe-deep">
        {open ? "Ikut main" : "Lihat detail"}
      </Link>
    </section>
  );
}

const cover = "shimmer block w-full rounded-2xl bg-cream object-cover";

export function FlyerCard({ event, past }: { event: ClubEvent; past: boolean }) {
  const d = dateParts(event.date);
  return (
    <Link href={`/events/${event.slug}`} className="press block w-40 sm:w-56">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={event.flyerId ? mediaUrl(event.flyerId) : "/brand/nobe-mascot.png"} alt={`Flyer ${event.title}`} loading="lazy" className={`${cover} aspect-[4/5] ${past ? "opacity-60 grayscale" : ""}`} />
      <h3 className="mt-3 line-clamp-2 break-words font-bold leading-snug">{event.title}</h3>
      <p className="mt-0.5 text-sm text-muted">{Number(d.day)} {d.month.charAt(0) + d.month.slice(1).toLowerCase()}{past ? ", selesai" : ""}</p>
    </Link>
  );
}

/** Gambarnya penuh sekartu, judul nempel di bawah. Tanpa foto: pakai bola 3D. */
export function StoryCard({ article }: { article: Article }) {
  const img = articleImage(article);
  return (
    <Link href={`/articles/${article.slug}`} className="press relative flex aspect-[4/5] w-60 items-end overflow-hidden rounded-3xl glow-green text-paper sm:w-80">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img ? mediaUrl(img) : "/brand/3d/bola.webp"} alt="" loading="lazy" className={img ? "absolute inset-0 h-full w-full object-cover" : "absolute inset-x-6 top-4"} />
      <span className="absolute inset-0 bg-linear-to-t from-nobe-ink via-nobe-ink/55 via-35% to-transparent to-70%" />
      <span className="relative block p-4 sm:p-6">
        <span className="text-xs font-semibold text-ball sm:text-sm">{formatIsoDate(article.publishedAt)}</span>
        <h3 className="loud mt-1 line-clamp-4 break-words text-lg sm:text-2xl">{article.title}</h3>
      </span>
    </Link>
  );
}

/** Empat pintu cepat di bawah info event. */
export function QuickMenu({ recap }: { recap: string }) {
  const items = [
    { href: "/events", img: "jadwal", label: "Jadwal", bg: "glow-ball" },
    { href: "/articles", img: "obrolan", label: "Cerita", bg: "bg-cream" },
    { href: "/#foto", img: "kamera", label: "Galeri", bg: "glow-ink" },
    { href: recap ? `/articles/${recap}` : "/#club", img: recap ? "piala" : "raket", label: recap ? "Klasemen" : "Club", bg: "glow-green" },
  ];
  return (
    <nav aria-label="Menu cepat" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <ul className="grid grid-cols-4 gap-3 sm:gap-6">
        {items.map((m) => (
          <li key={m.label}>
            <Link href={m.href} className="press block text-center text-sm font-bold sm:text-lg">
              <span className={`relative mb-2 block aspect-square rounded-2xl sm:aspect-[2/1] sm:rounded-3xl ${m.bg}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/brand/3d/${m.img}.webp`} alt="" className="absolute inset-0 m-auto h-[108%] w-full object-contain drop-shadow-lg" />
              </span>
              {m.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const STEPS = [
  { rank: 1, h: "h-16 sm:h-28", cls: "bg-paper/90" }, // kiri: juara 2
  { rank: 0, h: "h-24 sm:h-44", cls: "bg-ball" }, // tengah: juara 1
  { rank: 2, h: "h-11 sm:h-20", cls: "bg-paper/70" }, // kanan: juara 3
];

/** Tiga besar dari klasemen terakhir. */
export function Podium({ article, rows }: { article: Article; rows: StandingRow[] }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 sm:px-6" aria-labelledby="podium-title">
      <Link href={`/articles/${article.slug}`} className="press grain relative grid gap-6 overflow-hidden rounded-3xl glow-green px-5 pt-6 text-paper sm:px-10 sm:pt-12 md:grid-cols-[1fr_1.3fr] md:items-end">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/3d/piala.webp" alt="" loading="lazy" className="bob absolute -right-5 -top-5 w-36 md:-left-6 md:bottom-auto md:right-auto md:top-0 md:w-56" />
        <div className="relative pr-28 md:pb-12 md:pr-0 md:pt-52">
          <h2 id="podium-title" data-rise className="loud text-[1.7rem] sm:text-5xl"><Loud text="Yang lagi *diincer*" /></h2>
          <p className="mt-2 text-sm text-paper/90 sm:text-base">{rows[0].name} masih di puncak. Ada yang mau gantiin? <span className="font-bold underline underline-offset-4">Lihat klasemen</span></p>
        </div>
        <ol data-rise className="relative grid grid-cols-3 items-end gap-2 sm:gap-3">
          {STEPS.map(({ rank, h, cls }) => (
            <li key={rank} className="min-w-0 text-center">
              <p className="truncate font-bold sm:text-xl">{rows[rank].name}</p>
              <p className="mb-2 text-sm text-paper/85">{rows[rank].points} poin</p>
              <div className={`bar grid ${h} place-items-center rounded-t-2xl font-varsity text-3xl text-ink sm:text-5xl ${cls}`}>
                <span className="sr-only">Juara </span>{rank + 1}
              </div>
            </li>
          ))}
        </ol>
      </Link>
    </section>
  );
}
