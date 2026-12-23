import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ShareButtons from "@/components/ShareButtons";
import CatIntro from "@/components/CatIntro";
import Wordmark from "@/components/Wordmark";
import { getEvent } from "@/lib/firestoreRest";
import { dateParts, todayJakarta } from "@/lib/format";
import { Markdown, plainText } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { SITE_URL } from "@/lib/site";
import JoinPanel from "./JoinPanel";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEvent(slug);
  if (!ev) return { title: "Event gak ketemu" };
  const d = dateParts(ev.date);
  const description = `${d.full}${ev.time ? ` · ${ev.time}` : ""} · ${ev.location}. ${plainText(ev.description, 110)}`;
  // Tanpa gambar sendiri, preview link pakai logo club.
  const image = ev.ogId ? `${SITE_URL}${mediaUrl(ev.ogId)}` : `${SITE_URL}/opengraph-image.jpg`;
  return {
    title: ev.title,
    description,
    alternates: { canonical: `/events/${ev.slug}` },
    openGraph: {
      type: "article",
      title: ev.title,
      description,
      url: `${SITE_URL}/events/${ev.slug}`,
      images: [{ url: image, alt: `Flyer ${ev.title}` }],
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
  const shareText = `${ev.title}\n${d.full}${ev.time ? ` · ${ev.time}` : ""}\n📍 ${ev.location}\n\nDaftar di sini:`;

  return (
    <article>
      <CatIntro />
      {/* Banner: flyer diblur jadi latar, flyer aslinya tampil utuh di depan */}
      <section className="relative overflow-hidden border-b-4 border-ink bg-nobe-ink">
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
                className="max-h-[36rem] w-full rounded-2xl border-4 border-ink bg-paper object-contain block-shadow"
              />
            ) : (
              <div className="grid aspect-[4/5] place-items-center rounded-2xl border-4 border-ink bg-nobe text-paper"><Wordmark className="h-auto w-3/4" /></div>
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
              <ShareButtons url={url} text={shareText} />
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
