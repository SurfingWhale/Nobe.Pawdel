import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import BannerStrip, { type Banner } from "@/components/BannerStrip";
import ClubTee from "@/components/ClubTee";
import { FlyerCard, NextMatch, Podium, SectionHead, StoryCard } from "@/components/home";
import PhotoGallery from "@/components/PhotoGallery";
import Reveal from "@/components/Reveal";
import { fetchDoc, listArticles, listEvents, listJoined, splitEvents } from "@/lib/firestoreRest";
import { countdownLabel, dateParts, todayJakarta } from "@/lib/format";
import { DEFAULT_INTRO, parseGallery, parseHomeSettings, resolveHomePhotos, type HomeSection } from "@/lib/homeSettings";
import { articleImage, bodyMediaIds } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { readStandings } from "@/lib/standings";

export const revalidate = 60;

const PILLARS = [
  { title: "Main bareng", body: "Datang sendiri? Nanti pulang udah punya partner main." },
  { title: "Naik level", body: "Salah pukul hari ini, rally lebih panjang minggu depan." },
  { title: "Nongkrong club", body: "Raket udah masuk tas. Obrolannya belum selesai." },
];

const KIT = [
  { name: "Home", bg: "bg-cream", tee: <ClubTee label="Kaos club hijau" /> },
  { name: "Away", bg: "bg-nobe", tee: <ClubTee label="Kaos club putih nomor 98" body="#fbfaf5" ink="#109b58" number="98" /> },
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
  // Podium & foto ngambil dari artikel recap paling baru yang punya isinya.
  const recap = articles.find((a) => readStandings(a.body).length >= 3) ?? null;
  const podium = recap ? readStandings(recap.body).slice(0, 3) : [];
  const picked = resolveHomePhotos(home.cards, parseGallery(gallery), articles.flatMap((a) => bodyMediaIds(a.body)));
  const photos = picked.photos.map((id) => ({ src: mediaUrl(id), caption: "" }));

  const joined = next ? await listJoined(next.slug) : [];

  // Banner atas dirakit otomatis: jadwal, cerita terbaru, galeri, ajakan main.
  const story = articles[0];
  const storyTop = story ? readStandings(story.body)[0]?.name : "";
  const banners: Banner[] = [
    ...upcoming.slice(0, 4).filter((e) => e.flyerId).map((e): Banner => ({
      href: `/events/${e.slug}`,
      chip: countdownLabel(e.date, e.time, today),
      title: e.title,
      meta: [dateParts(e.date).weekday, e.time, e.location].filter(Boolean).join(", "),
      img: mediaUrl(e.ogId || e.flyerId),
      look: "flyer",
    })),
    ...(story && articleImage(story) ? [{
      href: `/articles/${story.slug}`,
      chip: "Cerita baru",
      title: story.title,
      meta: storyTop ? `Juaranya ${storyTop}. Baca ceritanya` : "Baca ceritanya",
      img: mediaUrl(story.ogId || articleImage(story)),
      look: "flyer",
    } satisfies Banner] : []),
    ...(show("gallery") && photos.length >= 3 ? [{ href: "/#foto", chip: "Galeri", title: "Muka-muka NOBE", meta: "Ada muka kamu gak?", img: photos[0].src, look: "photo" } satisfies Banner] : []),
    { href: "/events", chip: "Pemula welcome", title: "Baru pegang raket? Gas aja", meta: "Datang sendiri juga gak apa-apa", img: "/brand/nobe-cat.svg", look: "cat" },
  ];

  // Urutan tampilnya ngikut pengaturan tab Beranda di panel admin.
  const section: Record<HomeSection, ReactNode> = {
    podium: recap && podium.length === 3 ? <Podium article={recap} rows={podium} /> : null,
    gallery: photos.length >= 3 ? (
      <section id="foto" className="scroll-mt-24 overflow-hidden" aria-labelledby="foto-title">
        <SectionHead id="foto-title" title="Muka-muka NOBE" note="Kenalan dulu. Siapa tahu minggu depan udah satu tim." />
        <PhotoGallery photos={photos} strip />
      </section>
    ) : null,
    stories: articles.length ? (
      <section aria-labelledby="cerita-title">
        <SectionHead id="cerita-title" title="Cerita habis main" note="Pertandingan selesai. Ceritanya belum." href="/articles" />
        <ul className="strip">{articles.slice(0, 8).map((a) => <li key={a.slug}><StoryCard article={a} /></li>)}</ul>
      </section>
    ) : null,
    flyers: others.length ? (
      <section aria-labelledby="flyer-title">
        <SectionHead id="flyer-title" title="Masih ada jadwal lagi" note="Malam itu gak bisa? Coba yang ini." href="/events" />
        <ul className="strip">{others.map((e) => <li key={e.slug}><FlyerCard event={e} past={false} /></li>)}</ul>
      </section>
    ) : past.length ? (
      <section aria-labelledby="flyer-title">
        <SectionHead id="flyer-title" title="Yang udah lewat" note="Udah kelar, buat diintip aja." href="/events" />
        <ul className="strip">{past.slice(0, 8).map((e) => <li key={e.slug}><FlyerCard event={e} past /></li>)}</ul>
      </section>
    ) : null,
    club: (
      <section id="club" className="scroll-mt-24" aria-labelledby="club-title">
        <SectionHead id="club-title" title="Bukan cuma lapangan" note="Datang karena padel, balik lagi karena orangnya." />
        {/* HP: geser ke samping. Layar lebar: tiga kolom. */}
        <div className="mx-auto max-w-6xl md:px-6">
        <ul className="strip md:grid md:grid-cols-3 md:gap-8 md:p-0">
          {PILLARS.map((p, i) => (
            <li key={p.title} className="w-64 md:w-auto">
              {picked.cards[i] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(picked.cards[i])} alt="" loading="lazy" className="shimmer aspect-[4/3] w-full rounded-2xl bg-cream object-cover object-[50%_25%]" />
              ) : null}
              <h3 className="mt-3 text-lg font-bold">{p.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{p.body}</p>
            </li>
          ))}
        </ul>
        </div>
      </section>
    ),
    kit: (
      <section aria-labelledby="kit-title">
        <SectionHead id="kit-title" title="Club kit" note="Green on court. NOBE off court." />
        <ul className="mx-auto grid max-w-6xl grid-cols-3 gap-3 px-4 sm:gap-6 sm:px-6">
          {KIT.map((k) => (
            <li key={k.name} className="text-center">
              <div className={`rounded-2xl p-3 sm:p-10 ${k.bg}`}>{k.tee}</div>
              <p className="mt-2 text-sm font-semibold">{k.name}</p>
            </li>
          ))}
        </ul>
      </section>
    ),
  };

  return (
    <>
      <Reveal />
      <section className="overflow-hidden bg-nobe pb-3 text-paper sm:pb-6">
        <div className="mx-auto max-w-6xl px-4 pb-4 pt-5 sm:px-6 sm:pb-10 sm:pt-12 lg:flex lg:items-end lg:justify-between lg:gap-10">
          <h1 className="hero-title font-display">
            {["Gak", "harus", "jago"].map((w, i) => <Fragment key={w}><span className="hero-word" style={{ "--i": i } as React.CSSProperties}>{w}</span> </Fragment>)}
            <br />
            <span className="hero-word" style={{ "--i": 4 } as React.CSSProperties}>buat</span>{" "}
            <span className="hero-word relative text-ball" style={{ "--i": 5 } as React.CSSProperties}>
              mulai.
              <svg viewBox="0 0 200 14" preserveAspectRatio="none" className="absolute -bottom-[0.14em] left-0 h-[0.16em] w-full" aria-hidden>
                <path className="hero-line" pathLength={1} d="M3 9C45 3 80 12 118 6S176 5 197 8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-4 max-w-sm leading-relaxed text-paper/95 sm:text-lg">{home.intro || DEFAULT_INTRO}</p>
        </div>
        <BannerStrip banners={banners} />
      </section>

      <NextMatch event={next} label={next ? countdownLabel(next.date, next.time, today) : ""} joined={joined} />

      <div className="grid grid-cols-1 gap-14 py-14 sm:gap-24 sm:py-24">
        {home.order.map((k) => (show(k) ? <Fragment key={k}>{section[k]}</Fragment> : null))}
      </div>
    </>
  );
}
