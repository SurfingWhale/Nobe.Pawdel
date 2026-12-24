import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import BannerStrip, { type Banner } from "@/components/BannerStrip";
import ClubTee from "@/components/ClubTee";
import { FlyerCard, NextMatch, Scoreboard, SectionHead, StoryCard } from "@/components/home";
import PhotoGallery from "@/components/PhotoGallery";
import { fetchDoc, listArticles, listEvents, listJoined, splitEvents } from "@/lib/firestoreRest";
import { countdownLabel, dateParts, todayJakarta } from "@/lib/format";
import { DEFAULT_INTRO, parseGallery, parseHomeSettings, resolveHomePhotos, type HomeSection } from "@/lib/homeSettings";
import { articleImage, bodyMediaIds } from "@/lib/markdown";
import { mediaUrl, pic } from "@/lib/media";
import { seasonTable } from "@/lib/season";
import { readStandings } from "@/lib/standings";

export const revalidate = 60;

const PILLARS = [
  { title: "Datang sendiri, pulang ada partner", body: "Main bareng" },
  { title: "Kena kaca? Lanjut, masih hidup", body: "Naik level" },
  { title: "Raket masuk tas, obrolan belum", body: "Nongkrong club" },
];

const KIT = [
  { name: "Home", bg: "bg-cream", tee: <ClubTee label="Kaos club hijau" /> },
  { name: "Away", bg: "bg-nobe text-paper", tee: <ClubTee label="Kaos club putih nomor 98" body="#fbfaf5" ink="#109b58" number="98" /> },
  { name: "Night", bg: "bg-ball", tee: <ClubTee label="Kaos club hitam" body="#141414" ink="#dff24b" trim="#141414" /> },
];

export default async function Home() {
  const [events, articles, saved, gallery] = await Promise.all([
    listEvents(),
    listArticles(),
    fetchDoc("settings/home"),
    fetchDoc("settings/gallery"),
  ]);
  const home = parseHomeSettings(saved);
  const show = (k: HomeSection) => !home.hidden.includes(k);
  const today = todayJakarta();
  const { upcoming, past } = splitEvents(events);
  const next = upcoming[0] ?? null;
  const others = upcoming.slice(1, 9);
  // Papan skor & foto ngambil dari artikel recap paling baru yang punya isinya.
  const recap = articles.find((a) => readStandings(a.body).length >= 3) ?? null;
  const season = seasonTable(articles);
  const podium = recap ? readStandings(recap.body).slice(0, 5) : [];
  const picked = resolveHomePhotos(home.cards, parseGallery(gallery), articles.flatMap((a) => bodyMediaIds(a.body)));
  const photos = picked.photos.map((id) => ({ src: mediaUrl(id), caption: "" }));

  const joined = next ? await listJoined(next.slug) : [];

  // Banner atas dirakit otomatis: jadwal, cerita terbaru, galeri, ajakan main.
  const story = articles[0];
  const banners: Banner[] = [
    ...upcoming.slice(0, 4).filter((e) => e.flyerId).map((e): Banner => ({
      href: `/events/${e.slug}`,
      chip: countdownLabel(e.date, e.time, today),
      title: e.title,
      meta: [dateParts(e.date).weekday, e.time, e.location].filter(Boolean).join(", "),
      img: mediaUrl(e.ogId || e.flyerId),
      look: "flyer",
      cta: e.status === "open" ? "Ikut main" : "Lihat detail",
    })),
    ...(story && articleImage(story) ? [{
      href: `/articles/${story.slug}`,
      chip: "Baru tayang",
      title: story.title,
      meta: "",
      cta: "Baca",
      img: mediaUrl(story.ogId || articleImage(story)),
      look: "flyer",
    } satisfies Banner] : []),
    ...(show("gallery") && photos.length >= 3 ? [{ href: "/#foto", chip: "Galeri", title: "Muka-muka NOBE", meta: "Ada muka kamu gak?", cta: "Cek galeri", img: photos[0].src, look: "photo" } satisfies Banner] : []),
    { href: "/events", chip: "Pemula welcome", title: "Baru pegang raket?", meta: "Sama, kita juga pernah.", cta: "Cari jadwal", img: "/brand/gear.svg", look: "art" },
  ];

  // Urutan tampilnya ngikut pengaturan tab Beranda di panel admin.
  const section: Record<HomeSection, ReactNode> = {
    podium: recap ? <Scoreboard article={recap} rows={podium} leader={season.sessions.length > 1 ? season.rows[0] : undefined} /> : null,
    gallery: photos.length >= 3 ? (
      <section id="foto" className="scroll-mt-24 overflow-hidden" aria-labelledby="foto-title">
        <SectionHead id="foto-title" title="Muka-muka NOBE" />
        <div data-rise="isi"><PhotoGallery photos={photos} strip /></div>
      </section>
    ) : null,
    stories: articles.length ? (
      <section aria-labelledby="cerita-title">
        <SectionHead id="cerita-title" title="Habis main, cerita" href="/articles" />
        <ul data-rise="isi" className="strip">{articles.slice(0, 8).map((a) => <li key={a.slug}><StoryCard article={a} /></li>)}</ul>
      </section>
    ) : null,
    flyers: others.length ? (
      <section aria-labelledby="flyer-title">
        <SectionHead id="flyer-title" title="Malam lain bisa juga" href="/events" />
        <ul data-rise="isi" className="strip">{others.map((e) => <li key={e.slug}><FlyerCard event={e} past={false} /></li>)}</ul>
      </section>
    ) : past.length ? (
      <section aria-labelledby="flyer-title">
        <SectionHead id="flyer-title" title="Kamu kelewat ini" href="/events" />
        <ul data-rise="isi" className="strip">{past.slice(0, 8).map((e) => <li key={e.slug}><FlyerCard event={e} past /></li>)}</ul>
      </section>
    ) : null,
    club: (
      <section id="club" className="scroll-mt-24" aria-labelledby="club-title">
        <SectionHead id="club-title" title="Bukan cuma lapangan" note="Datang karena padel, balik lagi karena orangnya." />
        {/* HP: geser ke samping. Layar lebar: tiga kolom. */}
        <div className="mx-auto max-w-6xl md:px-6">
        <ul data-rise="isi" className="strip md:grid md:grid-cols-3 md:gap-8 md:p-0">
          {PILLARS.map((p, i) => (
            <li key={p.title} className="w-56 md:w-auto">
              {picked.cards[i] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img {...pic(mediaUrl(picked.cards[i]), "(min-width: 48rem) 22rem, 14rem")} alt="" loading="lazy" className="shimmer arch aspect-[4/5] w-full border-2 border-ink bg-cream object-cover object-[50%_25%]" />
              ) : null}
              <div className="mt-3 flex items-start gap-3">
                <span className="font-varsity text-4xl leading-none text-nobe" aria-hidden>{i + 1}</span>
                <div>
                  <h3 className="text-lg font-bold leading-snug lg:text-2xl">{p.title}</h3>
                  <p className="mt-0.5 text-sm text-muted lg:text-base">{p.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        </div>
      </section>
    ),
    kit: (
      <section aria-labelledby="kit-title">
        <SectionHead id="kit-title" title="Green on court" />
        <ul data-rise="isi" className="mx-auto grid max-w-6xl grid-cols-3 gap-3 px-4 sm:gap-6 sm:px-6">
          {KIT.map((k) => (
            <li key={k.name} className={`relative overflow-hidden rounded-xl border-2 border-ink px-2 pb-3 pt-4 text-center sm:p-10 ${k.bg}`}>
              {k.tee}
              <p className="loud mt-2 text-xs sm:text-2xl">{k.name}</p>
            </li>
          ))}
        </ul>
      </section>
    ),
  };

  return (
    <>
      <section className="overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-16 md:grid md:grid-cols-[1.25fr_1fr] md:items-center md:gap-10">
          <h1 className="hero-title loud">
            {["Gak harus", "jago buat"].map((t, i) => (
              <Fragment key={t}><span className="hero-word" style={{ "--i": i } as React.CSSProperties}>{t}</span> <br /></Fragment>
            ))}
            <span className="hero-word" style={{ "--i": 2 } as React.CSSProperties}><span className="mark">mulai</span></span>
          </h1>
          {/* Kucingnya keluar dari lengkungan, raketnya nyusul ke samping judul. */}
          <div className="contents md:block">
            <picture>
              {/* HP yang di-set "kurangi gerakan" dapat gambar diam */}
              <source media="(prefers-reduced-motion: reduce)" srcSet="/brand/aksi.png" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/aksi.svg" alt="Maskot NOBE: kucing pakai headband lagi ngayun raket padel" width={700} height={460} fetchPriority="high" className="-mr-6 -mt-9 ml-auto h-auto w-[92%] max-w-md md:mr-0 md:mt-0 md:w-full md:max-w-none" />
            </picture>
            <p className="hero-late mt-3 text-sm leading-relaxed text-muted sm:text-lg">{home.intro || DEFAULT_INTRO}</p>
          </div>
        </div>
        <div className="hero-late mt-5 sm:mt-14" style={{ "--i": 1 } as React.CSSProperties}><BannerStrip banners={banners} /></div>
      </section>

      <NextMatch event={next} label={next ? countdownLabel(next.date, next.time, today) : ""} joined={joined} />

      <div className="grid grid-cols-1 gap-20 py-16 sm:gap-32 sm:py-28">
        {home.order.map((k) => (show(k) ? <Fragment key={k}>{section[k]}</Fragment> : null))}
      </div>
    </>
  );
}
