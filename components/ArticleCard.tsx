import Link from "next/link";
import { formatIsoDate } from "@/lib/format";
import { articleImage } from "@/lib/markdown";
import { mediaUrl, pic } from "@/lib/media";
import type { Article } from "@/lib/types";

export default function ArticleCard({ article }: { article: Article }) {
  return (
    <Link
      href={`/articles/${article.slug}`}
      className="group grid grid-cols-[7rem_1fr] gap-4 press rounded-2xl py-2 sm:grid-cols-[10rem_1fr]"
    >
      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-cream">
        {articleImage(article) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            {...pic(mediaUrl(articleImage(article)), "(min-width: 40rem) 10rem, 7rem")}
            alt=""
            loading="lazy"
            className="shimmer h-full w-full bg-cream object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/brand/nobe-mascot.png" alt="" loading="lazy" className="bg-nobe h-full w-full object-contain p-1" />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted">{formatIsoDate(article.publishedAt)}</p>
        <h3 className="mt-1 line-clamp-2 text-lg font-bold leading-snug group-hover:text-nobe-deep sm:text-2xl">
          {article.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{article.excerpt}</p>
      </div>
    </Link>
  );
}
