import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import BannerStrip, { type Banner } from "@/components/BannerStrip";
import ClubTee from "@/components/ClubTee";
import { FlyerCard, NextMatch, Podium, QuickMenu, SectionHead, StoryCard } from "@/components/home";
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
  { title: "Datang sendiri, pulang ada partner", body: "Main bareng" },
  { title: "Kena kaca? Lanjut, masih hidup", body: "Naik level" },
  { title: "Raket masuk tas, obrolan belum", body: "Nongkrong club" },
];

const KIT = [
  { name: "Home", bg: "bg-cream", tee: <ClubTee label="Kaos club hijau" /> },
  { name: "Away", bg: "glow-green text-paper", tee: <ClubTee label="Kaos club putih nomor 98" body="#fbfaf5" ink="#109b58" number="98" /> },
  { name: "Night", bg: "glow-ball", tee: <ClubTee label="Kaos club hitam" body="#141414" ink="#dff24b" trim="#141414" /> },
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
    ...(recap && podium.length === 3 ? [{
      href: `/articles/${recap.slug}`,
      chip: "Klasemen terakhir",
      title: `Kejar ${podium[0].name}`,
      meta: `${podium[0].points} poin. Berani?`,
      img: "/brand/3d/piala.webp",
      look: "3d",
      bg: "glow-ink",
      cta: "Lihat klasemen",
    } satisfies Banner] : []),
    ...(story && story !== recap && articleImage(story) ? [{
      href: `/articles/${story.slug}`,
      chip: "Baru tayang",
      title: story.title,
      meta: "",
      cta: "Baca",
      img: mediaUrl(story.ogId || articleImage(story)),
      look: "flyer",
    } satisfies Banner] : []),
    ...(show("gallery") && photos.length >= 3 ? [{ href: "/#foto", chip: "Galeri", title: "Muka-muka NOBE", meta: "Ada muka kamu gak?", cta: "Cek galeri", img: photos[0].src, look: "photo" } satisfies Banner] : []),
    { href: "/events", chip: "Pemula welcome", title: "Baru pegang raket?", meta: "Sama, kita juga pernah.", cta: "Cari jadwal", img: "/brand/3d/raket.webp", look: "3d", bg: "glow-ball" },
  ];

  // Urutan tampilnya ngikut pengaturan tab Beranda di panel admin.
  const section: Record<HomeSection, ReactNode> = {
    podium: recap && podium.length === 3 ? <Podium article={recap} rows={podium} /> : null,
    gallery: photos.length >= 3 ? (
      <section id="foto" className="scroll-mt-24 overflow-hidden" aria-labelledby="foto-title">
        <SectionHead id="foto-title" title="Muka-muka *NOBE*" note="Kenalan dulu. Siapa tahu minggu depan udah satu tim." />
        <PhotoGallery photos={photos} strip />
      </section>
    ) : null,
    stories: articles.length ? (
      <section aria-labelledby="cerita-title" className="grain relative isolate overflow-hidden glow-ink py-12 text-paper sm:py-20">
        <span className="ghost loud -z-10" aria-hidden>Cerita</span>
        <SectionHead dark id="cerita-title" title="Habis main, *cerita*" note="Pertandingan selesai. Ceritanya belum." href="/articles" />
        <ul className="strip relative z-10">{articles.slice(0, 8).map((a) => <li key={a.slug}><StoryCard article={a} /></li>)}</ul>
      </section>
    ) : null,
    flyers: others.length ? (
      <section aria-labelledby="flyer-title">
        <SectionHead id="flyer-title" title="Malam lain *bisa* juga" note="Yang itu gak bisa? Nih, cadangannya." href="/events" />
        <ul className="strip">{others.map((e) => <li key={e.slug}><FlyerCard event={e} past={false} /></li>)}</ul>
      </section>
    ) : past.length ? (
      <section aria-labelledby="flyer-title">
        <SectionHead id="flyer-title" title="Kamu *kelewat* ini" note="Nyesel dikit gak apa-apa. Minggu depan ada lagi." href="/events" />
        <ul className="strip">{past.slice(0, 8).map((e) => <li key={e.slug}><FlyerCard event={e} past /></li>)}</ul>
      </section>
    ) : null,
    club: (
      <section id="club" className="scroll-mt-24" aria-labelledby="club-title">
        <SectionHead id="club-title" title="Bukan cuma *lapangan*" note="Datang karena padel, balik lagi karena orangnya." />
        {/* HP: geser ke samping. Layar lebar: tiga kolom. */}
        <div className="mx-auto max-w-6xl md:px-6">
        <ul className="strip md:grid md:grid-cols-3 md:gap-8 md:p-0">
          {PILLARS.map((p, i) => (
            <li key={p.title} className="grain relative flex aspect-[4/5] w-64 items-end overflow-hidden rounded-3xl glow-green text-paper md:w-auto">
              {picked.cards[i] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(picked.cards[i])} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_25%]" />
              ) : null}
              <span className="absolute inset-0 bg-linear-to-t from-nobe-ink via-nobe-ink/60 via-40% to-transparent to-80%" />
              <div className="relative z-10 p-5">
                <p className="text-sm font-bold text-ball">{p.body}</p>
                <h3 className="loud mt-1 text-xl lg:text-3xl">{p.title}</h3>
              </div>
            </li>
          ))}
        </ul>
        </div>
      </section>
    ),
    kit: (
      <section aria-labelledby="kit-title">
        <SectionHead id="kit-title" title="Green on *court*" note="NOBE off court." />
        <ul className="mx-auto grid max-w-6xl grid-cols-3 gap-3 px-4 sm:gap-6 sm:px-6">
          {KIT.map((k) => (
            <li key={k.name} className={`relative overflow-hidden rounded-3xl px-2 pb-3 pt-4 text-center sm:p-10 ${k.bg}`}>
              {k.tee}
              <p className="loud mt-2 text-sm sm:text-3xl">{k.name}</p>
            </li>
          ))}
        </ul>
      </section>
    ),
  };

  return (
    <>
      <Reveal />
      <section className="grain relative overflow-hidden glow-green pb-3 text-paper sm:pb-6">
        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-5 pt-6 sm:px-6 sm:pb-12 sm:pt-14">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/3d/raket1.webp" alt="" fetchPriority="high" className="bob absolute -right-7 top-[4.75rem] w-44 max-[359px]:w-32 sm:right-0 sm:top-4 sm:w-80 lg:w-[27rem]" />
          <h1 className="hero-title loud relative">
            <span className="hero-word" style={{ "--i": 0 } as React.CSSProperties}>Gak</span>{" "}
            <span className="hero-word" style={{ "--i": 1 } as React.CSSProperties}>harus</span>{" "}
            <br />
            <span className="hero-word" style={{ "--i": 2 } as React.CSSProperties}>jago</span>{" "}
            <br />
            <span className="hero-word" style={{ "--i": 3 } as React.CSSProperties}>buat</span>{" "}
            <br />
            <span className="hero-word" style={{ "--i": 4 } as React.CSSProperties}><span className="mark">mulai</span></span>
          </h1>
          <p className="relative mt-4 max-w-[15rem] text-sm leading-relaxed text-paper/95 sm:mt-6 sm:max-w-sm sm:text-lg">{home.intro || DEFAULT_INTRO}</p>
        </div>
        <div className="relative z-10"><BannerStrip banners={banners} /></div>
      </section>

      <NextMatch event={next} label={next ? countdownLabel(next.date, next.time, today) : ""} joined={joined} />
      <QuickMenu recap={recap?.slug ?? ""} />

      <div className="grid grid-cols-1 gap-14 py-14 sm:gap-24 sm:py-24">
        {home.order.map((k) => (show(k) ? <Fragment key={k}>{section[k]}</Fragment> : null))}
      </div>
    </>
  );
}
