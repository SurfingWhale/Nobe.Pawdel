import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ShareButtons from "@/components/ShareButtons";
import CatIntro from "@/components/CatIntro";
import Wordmark from "@/components/Wordmark";
import EventCard from "@/components/EventCard";
import ScrollBox from "@/components/ScrollBox";
import { getEvent, listEvents, splitEvents } from "@/lib/firestoreRest";
import { dateParts, todayJakarta } from "@/lib/format";
import { Markdown, plainText } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { FORMATS, shareImage } from "@/lib/share";
import { SITE_URL } from "@/lib/site";
import JoinPanel from "./JoinPanel";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEvent(slug);
  if (!ev) return { title: "Event gak ketemu" };
  const d = dateParts(ev.date);
  const when = [d.full, ev.time, ev.location].filter(Boolean).join(" · ");
  const description = [when, plainText(ev.description, 110)].filter(Boolean).join(". ");
  const image = `${SITE_URL}${shareImage("events", ev, "og")}`;
  return {
    title: ev.title,
    description,
    alternates: { canonical: `/events/${ev.slug}` },
    openGraph: {
      type: "article",
      title: ev.title,
      description,
      url: `${SITE_URL}/events/${ev.slug}`,
      images: [{ url: image, width: FORMATS.og.w, height: FORMATS.og.h, type: "image/jpeg", alt: `Flyer ${ev.title}` }],
    },
    twitter: { card: "summary_large_image", title: ev.title, description, images: [image] },
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const ev = await getEvent(slug);
  if (!ev) notFound();
  const d = dateParts(ev.date);
  const past = ev.date < todayJakarta();
  const url = `${SITE_URL}/events/${ev.slug}`;
  const shareText = [
    ev.title,
    [d.full, ev.time].filter(Boolean).join(" · "),
    ev.location ? `📍 ${ev.location}` : "",
    "",
    past ? "Lihat di sini:" : "Daftar di sini:",
  ].filter((l, i) => l || i === 3).join("\n");
  const others = splitEvents(await listEvents(), todayJakarta()).upcoming.filter((e) => e.slug !== ev.slug);

  return (
    <article>
      <CatIntro />
      {/* Banner: flyer diblur jadi latar, flyer aslinya tampil utuh di depan */}
      <section className="relative overflow-hidden border-b border-ink/15 bg-nobe-ink">
        {ev.flyerId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(ev.flyerId)}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-b from-nobe/40 to-nobe-ink/80" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-[minmax(0,26rem)_1fr] md:py-14">
          <div className="mx-auto w-full max-w-sm md:max-w-none">
            {ev.flyerId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mediaUrl(ev.flyerId)}
                alt={`Flyer ${ev.title}`}
                width={ev.flyerW || undefined}
                height={ev.flyerH || undefined}
                className="max-h-[36rem] w-full rounded-2xl border border-ink/15 bg-paper object-contain block-shadow"
              />
            ) : (
              <div className="grid aspect-[4/5] place-items-center rounded-2xl border border-ink/15 bg-nobe text-paper"><Wordmark className="h-auto w-3/4" /></div>
            )}
          </div>
          <div className="text-paper">
            <Link href="/events" className="eyebrow text-ball hover:underline">← Semua event</Link>
            <h1 className="mt-3 font-display text-4xl uppercase leading-[0.95] sm:text-6xl">{ev.title}</h1>
            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              <Info label="Tanggal" value={d.full} />
              <Info label="Jam" value={ev.time || "—"} />
              <Info label="Lokasi" value={ev.location || "—"} wide />
            </dl>
            <div className="mt-6">
              <ShareButtons url={url} text={shareText} name={ev.slug} banners={{ story: shareImage("events", ev, "story"), feed: shareImage("events", ev, "feed") }} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="eyebrow text-nobe">Detail sesi</p>
          <div className="prose-nobe mt-3">
            {ev.description ? <Markdown source={ev.description} /> : <p>Detail lengkapnya ada di flyer.</p>}
          </div>
        </div>
        <JoinPanel slug={ev.slug} quota={ev.quota} closed={ev.status === "closed" || past} past={past} />
      </section>

      {/* Yang datang dari link share bisa lanjut lihat jadwal lain. */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl uppercase">Event lainnya <span className="text-nobe">({others.length})</span></h2>
          <Link href="/events" className="rounded-full border border-ink/15 bg-ball px-5 py-2 text-sm font-extrabold uppercase block-shadow-sm">Buka katalog event →</Link>
        </div>
        {others.length ? (
          <ScrollBox label="Event lainnya">
            <ul className="grid gap-3 lg:grid-cols-2">
              {others.map((e) => (
                <li key={e.slug}><EventCard event={e} /></li>
              ))}
            </ul>
          </ScrollBox>
        ) : (
          <p className="font-semibold text-muted">Belum ada jadwal lain. Event yang udah lewat ada di katalog.</p>
        )}
      </section>
    </article>
  );
}

function Info({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`rounded-2xl border-2 border-paper/30 bg-ink/30 px-4 py-3 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="eyebrow text-ball">{label}</dt>
      <dd className="mt-1 text-lg font-bold">{value}</dd>
    </div>
  );
}
