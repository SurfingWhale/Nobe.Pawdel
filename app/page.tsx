import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import BannerStrip, { type Banner } from "@/components/BannerStrip";
import ClubTee from "@/components/ClubTee";
import { FlyerCard, NextMatch, Podium, SectionHead, StoryCard } from "@/components/home";
import PhotoGallery from "@/components/PhotoGallery";
import Wordmark from "@/components/Wordmark";
import { fetchDoc, listArticles, listEvents, listJoined, splitEvents } from "@/lib/firestoreRest";
import { countdownLabel, dateParts, todayJakarta } from "@/lib/format";
import { DEFAULT_INTRO, parseGallery, parseHomeSettings, resolveHomePhotos, type HomeSection } from "@/lib/homeSettings";
import { articleImage, bodyMediaIds } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { readStandings } from "@/lib/standings";

export const revalidate = 60;

const PILLARS = [
  { title: "Main bareng", body: "Sesi rutin tiap minggu. Datang sendiri juga gak apa-apa, partner dicariin di lapangan." },
  { title: "Naik level", body: "Drill, mini turnamen, dan tips dari yang lebih dulu main. Pelan-pelan tapi kerasa." },
  { title: "Nongkrong club", body: "Habis main gak langsung bubar. Ngopi, ngobrol, bikin rencana sesi berikutnya." },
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
  const { upcoming, past } = splitEvents(events, today);
  const next = upcoming[0] ?? null;
  const others = [...upcoming.slice(1), ...past].slice(0, 10);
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
    ...(show("gallery") && photos.length >= 3 ? [{ href: "/#foto", chip: "Galeri", title: "Muka-muka NOBE", meta: "Ada kamu gak di sini?", img: photos[0].src, look: "photo" } satisfies Banner] : []),
    { href: "/events", chip: "Pemula welcome", title: "Baru pegang raket? Gas aja", meta: "Datang sendiri juga gak apa-apa", img: "/brand/nobe-cat.svg", look: "cat" },
  ];

  // Urutan tampilnya ngikut pengaturan tab Beranda di panel admin.
  const section: Record<HomeSection, ReactNode> = {
    podium: recap && podium.length === 3 ? <Podium article={recap} rows={podium} /> : null,
    gallery: photos.length >= 3 ? (
      <section id="foto" className="scroll-mt-24 overflow-hidden" aria-labelledby="foto-title">
        <SectionHead id="foto-title" title="Muka-muka NOBE" note="Geser terus, tap buat gedein." />
        <PhotoGallery photos={photos} strip />
      </section>
    ) : null,
    stories: articles.length ? (
      <section aria-labelledby="cerita-title">
        <SectionHead id="cerita-title" title="Cerita habis main" href="/articles" />
        <ul className="strip">{articles.slice(0, 8).map((a) => <li key={a.slug}><StoryCard article={a} /></li>)}</ul>
      </section>
    ) : null,
    flyers: others.length ? (
      <section aria-labelledby="flyer-title">
        <SectionHead id="flyer-title" title="Event lainnya" href="/events" />
        <ul className="strip">{others.map((e) => <li key={e.slug}><FlyerCard event={e} past={e.date < today} /></li>)}</ul>
      </section>
    ) : null,
    club: (
      <section id="club" className="scroll-mt-24" aria-labelledby="club-title">
        <SectionHead id="club-title" title="Bukan cuma lapangan" />
        {/* HP: geser ke samping. Layar lebar: tiga kolom. */}
        <div className="mx-auto max-w-6xl md:px-6">
        <ul className="strip md:grid md:grid-cols-3 md:gap-8 md:p-0">
          {PILLARS.map((p, i) => (
            <li key={p.title} className="w-64 md:w-auto">
              {picked.cards[i] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(picked.cards[i])} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl bg-cream object-cover object-[50%_25%]" />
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
        <SectionHead id="kit-title" title="Club kit" note="Hijau NOBE, putih bersih, dan si kucing headband." />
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
      <section className="overflow-hidden bg-nobe pb-3 text-paper sm:pb-6">
        <div className="mx-auto max-w-6xl px-4 pb-6 pt-7 sm:px-6 sm:pb-10 sm:pt-12 md:grid md:grid-cols-[1.2fr_1fr] md:items-end md:gap-10">
          <h1 className="font-display leading-none">
            <Wordmark className="block h-auto w-full max-w-xl" />
            <span className="mt-3 block font-sans text-sm font-bold sm:text-xl">Pawdel Club, now begin padel</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-paper/90 sm:text-lg">{home.intro || DEFAULT_INTRO}</p>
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
