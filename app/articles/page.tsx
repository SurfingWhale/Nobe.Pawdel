import type { Metadata } from "next";
import ArticleCard from "@/components/ArticleCard";
import EmptyState from "@/components/EmptyState";
import PageHead from "@/components/PageHead";
import ScrollBox from "@/components/ScrollBox";
import { listArticles } from "@/lib/firestoreRest";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Artikel",
  description: "Cerita sesi, tips main padel, dan kabar terbaru dari NOBE Pawdel Club.",
};

export default async function ArticlesPage() {
  const articles = await listArticles();
  return (
    <>
      <PageHead eyebrow="Dari club" title="Artikel" note="Recap sesi, tips main, dan cerita-cerita dari lapangan." />
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <ScrollBox label="Daftar artikel">
          {articles.length ? (
            <ul className="space-y-3">
              {articles.map((a) => (
                <li key={a.slug}><ArticleCard article={a} /></li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Belum ada artikel" note="Tulisan pertama lagi disiapin." />
          )}
        </ScrollBox>
      </section>
    </>
  );
}
