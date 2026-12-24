import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ScrollBox from "@/components/ScrollBox";
import ShareButtons from "@/components/ShareButtons";
import { listArticles } from "@/lib/firestoreRest";
import { getPlayer, SEASON } from "@/lib/season";
import { FORMATS, playerImage } from "@/lib/share";
import { SITE_URL } from "@/lib/site";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

const load = async (params: Props["params"]) => getPlayer(await listArticles(), (await params).slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  if (!p) return { title: "Pemain gak ketemu" };
  const title = `${p.name}, peringkat ${p.rank}`;
  const description = `${p.points} poin dari ${p.sessions} sesi di ${SEASON.name} NOBE Pawdel Club.`;
  const image = `${SITE_URL}${playerImage(p, "og")}`;
  return {
    title,
    description,
    alternates: { canonical: `/pemain/${p.slug}` },
    // Halaman orang: enak di-share, tapi gak perlu nongol waktu namanya di-Google.
    robots: { index: false },
    openGraph: { title, description, url: `${SITE_URL}/pemain/${p.slug}`, images: [{ url: image, width: FORMATS.og.w, height: FORMATS.og.h, type: "image/jpeg", alt: `Kartu pemain ${p.name}` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function PlayerPage({ params }: Props) {
  const p = await load(params);
  if (!p) notFound();
  const first = p.rank === 1;
  const longest = Math.max(...p.name.split(" ").map((w) => w.length));
  const stats = [
    { label: "Poin", value: p.points },
    { label: "Menang", value: p.won },
    { label: "Main", value: p.played },
    { label: "Sesi", value: p.sessions },
  ];
  return (
    <article>
      <header className={`overflow-hidden border-b-2 border-ink ${first ? "bg-ball text-ink" : "bg-nobe text-paper"}`}>
        <div className="mx-auto max-w-6xl px-4 pb-6 pt-3 sm:px-6 sm:pb-10">
          <Link href="/klasemen" className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4">Klasemen {SEASON.name}</Link>
          <div className="flex items-end justify-between gap-3">
            <p className="flex items-end gap-3 pb-5">
              <span className="font-varsity text-8xl leading-[0.8] sm:text-[11rem]">#{p.rank}</span>
              <span className="text-sm font-bold sm:text-lg">dari {p.of}</span>
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/kucing.png" alt="" width={529} height={554} className="hero-late h-44 w-auto shrink-0 sm:h-72" />
          </div>
          <h1 className={`loud break-words ${longest > 9 ? "text-3xl sm:text-6xl" : longest > 6 ? "text-4xl sm:text-7xl" : "text-6xl sm:text-9xl"}`}>
            <span className="hero-word" style={{ "--i": 0 } as React.CSSProperties}>{p.name}</span>
          </h1>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-12">
          <dl className="grid grid-cols-4 overflow-hidden rounded-xl border-2 border-ink">
            {stats.map((s, i) => (
              <div key={s.label} className={`flex flex-col-reverse py-4 text-center sm:py-6 ${i ? "border-l-2 border-ink" : ""}`}>
                <dt className="mt-1 text-xs font-bold text-muted sm:text-base">{s.label}</dt>
                <dd className="font-varsity text-3xl leading-none sm:text-5xl">{s.value}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="partner-title">
            <h2 id="partner-title" className="loud text-xl sm:text-2xl">Partner tersering</h2>
            {p.partner ? (
              <p className="mt-2 text-lg">
                <Link href={`/pemain/${p.partner.slug}`} className="font-bold text-nobe-deep underline underline-offset-4">{p.partner.name}</Link>, {p.partner.played} match bareng, menang {p.partner.won}.
              </p>
            ) : (
              <p className="mt-2 text-muted">Belum kecatat. Muncul begitu ada sesi yang skornya diisi per match.</p>
            )}
          </section>

          <section aria-labelledby="riwayat-title">
            <h2 id="riwayat-title" className="loud mb-3 text-xl sm:text-2xl">Sesi yang diikutin</h2>
            <ScrollBox label={`Sesi yang diikutin ${p.name}`} height="max-h-[26rem]">
              <ul>
                {p.history.map((s) => (
                  <li key={s.slug} className="border-t border-ink/20 first:border-0">
                    <Link href={`/articles/${s.slug}`} className="press grid grid-cols-[2.75rem_1fr_auto] items-center gap-2 py-3">
                      <span className="font-varsity text-2xl leading-none">#{s.place}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{s.title}</span>
                        <span className="text-sm text-muted">{s.date}</span>
                      </span>
                      <span className="font-varsity text-2xl leading-none">{s.points}<span className="sr-only"> poin</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </ScrollBox>
          </section>
        </div>

        <section aria-labelledby="pamer-title" className="self-start rounded-xl border-2 border-ink bg-nobe p-5 sm:p-6">
          <h2 id="pamer-title" className="loud mb-4 text-xl text-paper sm:text-2xl">Pamerin kartunya</h2>
          <ShareButtons
            url={`${SITE_URL}/pemain/${p.slug}`}
            text={`${p.name}, peringkat ${p.rank} di klasemen NOBE ${SEASON.name} dengan ${p.points} poin.`}
            name={p.slug}
            banners={{ story: playerImage(p, "story"), feed: playerImage(p, "feed") }}
            open
          />
        </section>
      </div>
    </article>
  );
}
