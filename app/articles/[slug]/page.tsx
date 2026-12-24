import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ShareButtons from "@/components/ShareButtons";
import { getArticle } from "@/lib/firestoreRest";
import { formatIsoDate } from "@/lib/format";
import { Markdown, plainText } from "@/lib/markdown";
import { mediaUrl, pic } from "@/lib/media";
import { FORMATS, shareImage } from "@/lib/share";
import { SITE_URL } from "@/lib/site";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return { title: "Cerita gak ketemu" };
  const description = a.excerpt || plainText(a.body);
  const image = `${SITE_URL}${shareImage("articles", a, "og")}`;
  return {
    title: a.title,
    description,
    alternates: { canonical: `/articles/${a.slug}` },
    openGraph: {
      type: "article",
      title: a.title,
      description,
      url: `${SITE_URL}/articles/${a.slug}`,
      publishedTime: a.publishedAt || undefined,
      images: [{ url: image, width: FORMATS.og.w, height: FORMATS.og.h, type: "image/jpeg", alt: a.title }],
    },
    twitter: { card: "summary_large_image", title: a.title, description, images: [image] },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();
  const url = `${SITE_URL}/articles/${a.slug}`;
  return (
    <article>
      <header className="border-b border-ink/15 bg-nobe text-paper">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <Link href="/articles" className="eyebrow text-ball hover:underline">← Semua cerita</Link>
          <h1 className="mt-4 title break-words text-4xl sm:text-6xl">{a.title}</h1>
          {a.excerpt ? <p className="mt-4 text-lg font-semibold text-paper/90">{a.excerpt}</p> : null}
          <p className="mt-4 eyebrow text-paper/70">{formatIsoDate(a.publishedAt)}</p>
        </div>
        <div className="varsity-stripes h-4 border-t border-ink/15" aria-hidden />
      </header>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {a.coverId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img {...pic(mediaUrl(a.coverId), "(min-width: 48rem) 45rem, 92vw")} alt="" className="mb-10 w-full rounded-3xl border border-ink/15 block-shadow" />
        ) : null}
        <div className="prose-nobe">
          <Markdown source={a.body} />
        </div>
        <div className="mt-12 rounded-3xl border border-ink/15 bg-nobe p-6">
          <p className="mb-4 loud text-xl text-paper">Share ke tim kamu</p>
          <ShareButtons url={url} text={a.title} name={a.slug} banners={{ story: shareImage("articles", a, "story"), feed: shareImage("articles", a, "feed") }} />
        </div>
      </div>
    </article>
  );
}
