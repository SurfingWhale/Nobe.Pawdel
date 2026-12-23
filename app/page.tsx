import Link from "next/link";
import ArticleCard from "@/components/ArticleCard";
import ClubBadge from "@/components/ClubBadge";
import ClubTee from "@/components/ClubTee";
import EmptyState from "@/components/EmptyState";
import EventCard from "@/components/EventCard";
import Marquee from "@/components/Marquee";
import ScrollBox from "@/components/ScrollBox";
import Wordmark from "@/components/Wordmark";
import { listArticles, listEvents, splitEvents } from "@/lib/firestoreRest";
import { todayJakarta } from "@/lib/format";

export const revalidate = 60;

const PILLARS = [
  {
    no: "01",
    title: "Main Bareng",
    body: "Sesi rutin tiap minggu. Datang sendiri juga gak apa-apa, partner dicariin di lapangan.",
    cls: "bg-nobe text-paper",
  },
  {
    no: "02",
    title: "Naik Level",
    body: "Drill, mini turnamen, dan tips dari yang lebih dulu main. Pelan-pelan tapi kerasa.",
    cls: "bg-ball text-ink",
  },
  {
    no: "03",
    title: "Nongkrong Club",
    body: "Habis main gak langsung bubar. Ngopi, ngobrol, bikin rencana sesi berikutnya.",
    cls: "bg-ink text-paper",
  },
];

export default async function Home() {
  const [events, articles] = await Promise.all([listEvents(), listArticles()]);
  const { upcoming, past } = splitEvents(events, todayJakarta());
  const shownEvents = upcoming.length ? upcoming : past.slice(0, 6);

  return (
    <>
      {/* HERO — blok warna hijau + lengkungan maskot */}
      <section className="relative overflow-hidden border-b-4 border-ink bg-nobe text-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pb-20 md:pt-16">
          <div className="relative z-10">
            <p className="eyebrow inline-block rounded-full border-2 border-ink bg-ball px-4 py-1.5 text-ink">
              Padel community · Est. 2026
            </p>
            <h1 className="mt-6 font-display leading-[0.82] tracking-tight">
              <Wordmark className="block h-auto w-full max-w-xl" />
              <span className="mt-3 block text-[1.05rem] font-sans font-extrabold tracking-[0.55em] sm:text-xl">
                PAWDEL CLUB
              </span>
            </h1>
            <p className="mt-6 max-w-md text-lg font-semibold text-paper/90">
              <span className="font-varsity text-ball">Now Begin Padel.</span> Club padel buat
              yang baru pegang raket sampai yang udah hafal tiap pantulan kaca. Datang, main,
              ketawa, ulang minggu depan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/events"
                className="rounded-full border-4 border-ink bg-ball px-6 py-3 font-extrabold uppercase tracking-wide text-ink block-shadow transition-transform hover:-translate-y-1"
              >
                Lihat event →
              </Link>
              <Link
                href="/#club"
                className="rounded-full border-4 border-paper px-6 py-3 font-extrabold uppercase tracking-wide hover:bg-paper hover:text-nobe"
              >
                Kenalan sama club
              </Link>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -right-10 -top-6 h-40 w-40 rounded-full bg-ball/90 md:h-56 md:w-56" aria-hidden />
            <div className="relative rounded-t-[50%_40%] border-4 border-ink bg-paper p-6 pt-10 block-shadow">
              <picture>
                {/* HP yang di-set "kurangi gerakan" dapat gambar diam */}
                <source media="(prefers-reduced-motion: reduce)" srcSet="/brand/nobe-mascot.png" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/nobe-cat.svg"
                  alt="Maskot NOBE: kucing pakai headband lagi ngayun raket padel"
                  width={488}
                  height={383}
                  className="h-auto w-full"
                />
              </picture>
              <div className="mt-4 flex items-center justify-between border-t-4 border-ink pt-3 text-ink">
                <span className="font-varsity text-2xl">NO. 01</span>
                <span className="eyebrow">Club Mascot</span>
              </div>
            </div>
          </div>
        </div>
        <div className="varsity-stripes h-5 border-t-4 border-ink" aria-hidden />
      </section>

      <Marquee />

      {/* EVENT + ARTIKEL — dua kotak scroll dengan tinggi sama */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-nobe">{upcoming.length ? "Jadwal terdekat" : "Event terakhir"}</p>
                <h2 className="font-display text-4xl uppercase leading-none sm:text-5xl">Event</h2>
              </div>
              <Link href="/events" className="font-extrabold uppercase text-nobe hover:underline">
                Semua →
              </Link>
            </div>
            <ScrollBox label="Daftar event">
              {shownEvents.length ? (
                <ul className="space-y-3">
                  {shownEvents.map((e) => (
                    <li key={e.slug}>
                      <EventCard event={e} past={!upcoming.length} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Belum ada event" note="Flyer sesi berikutnya bakal nongol di sini begitu diumumin." />
              )}
            </ScrollBox>
          </div>
          <div>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-nobe">Dari club</p>
                <h2 className="font-display text-4xl uppercase leading-none sm:text-5xl">Artikel</h2>
              </div>
              <Link href="/articles" className="font-extrabold uppercase text-nobe hover:underline">
                Semua →
              </Link>
            </div>
            <ScrollBox label="Daftar artikel">
              {articles.length ? (
                <ul className="space-y-3">
                  {articles.map((a) => (
                    <li key={a.slug}>
                      <ArticleCard article={a} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Belum ada artikel" note="Cerita sesi, tips main, dan kabar club bakal ditulis di sini." />
              )}
            </ScrollBox>
          </div>
        </div>
      </section>

      {/* CLUB CULTURE */}
      <section id="club" className="scroll-mt-20 border-y-4 border-ink bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="eyebrow text-nobe">Club culture</p>
          <h2 className="mt-2 max-w-3xl font-display text-4xl uppercase leading-[0.95] sm:text-6xl">
            Bukan cuma lapangan. <span className="text-nobe">Ini club.</span>
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PILLARS.map((p) => (
              <div key={p.no} className={`flex min-h-64 flex-col rounded-3xl border-4 border-ink p-6 block-shadow ${p.cls}`}>
                <span className="font-varsity text-6xl leading-none">{p.no}</span>
                <h3 className="mt-auto font-display text-3xl uppercase leading-none">{p.title}</h3>
                <p className="mt-3 text-sm font-semibold opacity-90">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLUB KIT — identitas merch */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow text-nobe">Club kit</p>
            <h2 className="mt-2 font-display text-4xl uppercase leading-[0.95] sm:text-5xl">
              Pakai warnanya, <br />bawa ceritanya.
            </h2>
            <p className="mt-4 max-w-sm text-muted">
              Hijau NOBE, putih bersih, dan si kucing headband. Identitas yang sama dari
              lapangan sampai tongkrongan.
            </p>
            <ClubBadge className="mt-8 h-44 w-44 drop-shadow-[6px_6px_0_#141414]" />
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-5">
            <div className="rounded-3xl border-4 border-ink bg-cream p-3">
              <ClubTee label="Kaos club hijau" />
              <p className="mt-2 text-center text-xs font-extrabold uppercase tracking-widest">Home</p>
            </div>
            <div className="rounded-3xl border-4 border-ink bg-nobe p-3 text-paper">
              <ClubTee label="Kaos club putih nomor 98" body="#fbfaf5" ink="#109b58" number="98" />
              <p className="mt-2 text-center text-xs font-extrabold uppercase tracking-widest">Away</p>
            </div>
            <div className="rounded-3xl border-4 border-ink bg-ball p-3">
              <ClubTee label="Kaos club hitam" body="#141414" ink="#dff24b" trim="#141414" />
              <p className="mt-2 text-center text-xs font-extrabold uppercase tracking-widest">Night</p>
            </div>
          </div>
        </div>
      </section>

      <Marquee tone="ball" />

      {/* CTA */}
      <section className="bg-nobe text-paper">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="max-w-2xl font-display text-4xl uppercase leading-[0.95] sm:text-6xl">
            Sesi berikutnya, <span className="text-ball">kamu ikut?</span>
          </h2>
          <Link
            href="/events"
            className="shrink-0 rounded-full border-4 border-ink bg-ball px-8 py-4 text-lg font-extrabold uppercase tracking-wide text-ink block-shadow transition-transform hover:-translate-y-1"
          >
            Daftar sekarang →
          </Link>
        </div>
      </section>
    </>
  );
}
