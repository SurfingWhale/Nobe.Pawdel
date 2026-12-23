import Link from "next/link";
import { formatIsoDate } from "@/lib/format";
import { articleImage } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import type { Article } from "@/lib/types";

export default function ArticleCard({ article }: { article: Article }) {
  return (
    <Link
      href={`/articles/${article.slug}`}
      className="group grid grid-cols-[7rem_1fr] gap-4 press rounded-2xl py-2 sm:grid-cols-[10rem_1fr]"
    >
      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-cream">
        {articleImage(article) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(articleImage(article))}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/brand/3d/bola.webp" alt="" loading="lazy" className="glow-green h-full w-full object-contain p-1" />
        )}
      </div>
      <div className="min-w-0">
        <p className="eyebrow text-nobe">{formatIsoDate(article.publishedAt)}</p>
        <h3 className="mt-1 line-clamp-2 loud text-base group-hover:text-nobe sm:text-xl">
          {article.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{article.excerpt}</p>
      </div>
    </Link>
  );
}
