import Link from "next/link";
import ClubBadge from "@/components/ClubBadge";
import ClubTee from "@/components/ClubTee";
import { FlyerCard, NextMatch, Podium, SectionHead, StoryCard } from "@/components/home";
import Marquee from "@/components/Marquee";
import PhotoGallery from "@/components/PhotoGallery";
import Wordmark from "@/components/Wordmark";
import { listArticles, listEvents, splitEvents } from "@/lib/firestoreRest";
import { countdownLabel, todayJakarta } from "@/lib/format";
import { bodyMediaIds } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { readStandings } from "@/lib/standings";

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
  const today = todayJakarta();
  const { upcoming, past } = splitEvents(events, today);
  const next = upcoming[0] ?? null;
  const others = [...upcoming.slice(1), ...past].slice(0, 10);
  // Podium & foto ngambil dari artikel recap paling baru yang punya isinya.
  const recap = articles.find((a) => readStandings(a.body).length >= 3) ?? null;
  const podium = recap ? readStandings(recap.body).slice(0, 3) : [];
  const photos = articles
    .flatMap((a) => bodyMediaIds(a.body))
    .slice(0, 12)
    .map((id) => ({ src: mediaUrl(id), caption: "" }));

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

      <NextMatch event={next} label={next ? countdownLabel(next.date, next.time, today) : ""} />

      {recap && podium.length === 3 ? <Podium article={recap} rows={podium} /> : null}

      {photos.length >= 3 ? (
        <section className="overflow-hidden border-b-4 border-ink bg-ball py-14" aria-labelledby="foto-title">
          <SectionHead id="foto-title" eyebrow="Dari lapangan" title="Muka-muka NOBE" tone="ink" note="Geser terus, gak ada ujungnya. Tap buat gedein." />
          <PhotoGallery photos={photos} strip />
        </section>
      ) : null}

      {/* CLUB CULTURE: foto asli dari sesi, dikasih blok warna club */}
      <section id="club" className="scroll-mt-20 border-b-4 border-ink bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="eyebrow text-nobe">Club culture</p>
          <h2 className="rise mt-2 max-w-3xl font-display text-4xl uppercase leading-[0.95] sm:text-6xl">
            Bukan cuma lapangan. <span className="text-nobe">Ini club.</span>
          </h2>
          {/* HP: geser ke samping. Layar lebar: tiga kolom. */}
          <div className="strip -mx-4 mt-8 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:p-0">
            {PILLARS.map((p, i) => {
              const photo = photos[photos.length - 1 - i];
              return (
                <div key={p.no} className={`flex w-[19rem] flex-col overflow-hidden rounded-3xl border-4 border-ink block-shadow md:w-auto ${p.cls}`}>
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.src} alt="" loading="lazy" className="aspect-[4/3] w-full border-b-4 border-ink object-cover object-[50%_25%]" />
                  ) : null}
                  <div className="flex flex-1 items-start gap-4 p-5">
                    <span className="font-varsity text-5xl leading-none">{p.no}</span>
                    <div>
                      <h3 className="font-display text-2xl uppercase leading-none">{p.title}</h3>
                      <p className="mt-2 text-sm font-semibold opacity-90">{p.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {articles.length || others.length ? (
        <section className="py-16" aria-labelledby="arsip-title">
          <SectionHead id="arsip-title" eyebrow="Dari club" title="Cerita & flyer" />
          <ul className="strip">
            {articles.slice(0, 6).map((a) => <li key={`a-${a.slug}`}><StoryCard article={a} /></li>)}
            {others.map((e) => <li key={`e-${e.slug}`}><FlyerCard event={e} past={e.date < today} /></li>)}
            <li className="grid w-60 content-center gap-3">
              <Link href="/articles" className="rounded-2xl border-4 border-ink bg-ball p-5 font-display text-lg uppercase leading-tight">Semua artikel →</Link>
              <Link href="/events" className="rounded-2xl border-4 border-ink bg-nobe p-5 font-display text-lg uppercase leading-tight text-paper">Semua event →</Link>
            </li>
          </ul>
        </section>
      ) : null}

      {/* CLUB KIT — identitas merch */}
      <section className="border-t-4 border-ink">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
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
