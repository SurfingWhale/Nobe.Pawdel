import type { Metadata } from "next";
import Link from "next/link";
import EmptyState from "@/components/EmptyState";
import PageHead from "@/components/PageHead";
import ScrollBox from "@/components/ScrollBox";
import { listArticles } from "@/lib/firestoreRest";
import { SEASON, seasonTable } from "@/lib/season";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Klasemen musim",
  description: "Poin semua sesi NOBE Pawdel Club dijumlah jadi satu. Cek posisi kamu.",
};

const COLS = "grid grid-cols-[2rem_1fr_2.5rem_3.25rem_3rem] items-baseline gap-1 px-4 sm:grid-cols-[4rem_1fr_6rem_6rem_6rem] sm:px-6";

export default async function SeasonPage() {
  const { rows, sessions } = seasonTable(await listArticles());
  return (
    <>
      <PageHead eyebrow={SEASON.name} title="Klasemen" note="Poin semua sesi dijumlah. Makin sering main, makin naik." art="/brand/piala.svg" />
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[1.6fr_1fr]">
        <section aria-label="Klasemen musim">
          {rows.length ? <p className="mb-3 text-sm text-muted sm:text-base">Tap nama buat buka kartunya.</p> : null}
          {rows.length ? (
            <div role="table" aria-label={`Klasemen ${SEASON.name}`} className="overflow-hidden rounded-xl border-2 border-ink">
              <div role="row" className={`${COLS} border-b-2 border-ink bg-nobe py-3 text-xs font-bold text-paper sm:text-sm`}>
                <span role="columnheader">#</span>
                <span role="columnheader">Nama</span>
                <span role="columnheader" className="text-right">Sesi</span>
                <span role="columnheader" className="text-right">Menang</span>
                <span role="columnheader" className="text-right">Poin</span>
              </div>
              <div role="rowgroup" tabIndex={0} className="enter max-h-[32rem] sm:max-h-[44rem] overflow-y-auto overscroll-y-contain">
                {rows.map((r, i) => (
                  <div role="row" key={r.name} className={`relative ${COLS} py-3 sm:py-4 ${i ? "border-t border-ink/20" : "bg-ball"}`}>
                    <span role="cell" className="font-varsity text-xl leading-none sm:text-3xl">{i + 1}</span>
                    <span role="cell" className="truncate text-lg font-bold sm:text-2xl">
                      {/* Area tap-nya sebaris penuh. */}
                      {r.slug ? <Link href={`/pemain/${r.slug}`} className="after:absolute after:inset-0">{r.name}</Link> : r.name}
                    </span>
                    <span role="cell" className="text-right text-sm sm:text-lg">{r.sessions}</span>
                    <span role="cell" className="text-right text-sm sm:text-lg">{r.won}</span>
                    <span role="cell" className="text-right font-varsity text-xl leading-none sm:text-3xl">{r.points}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-72"><EmptyState title="Belum ada skor" note="Klasemennya kebuka habis sesi pertama musim ini." /></div>
          )}
        </section>
        {sessions.length ? (
          <section aria-labelledby="sesi-title">
            <h2 id="sesi-title" className="loud mb-3 text-xl sm:text-2xl">{sessions.length} sesi dihitung</h2>
            <ScrollBox label="Sesi yang dihitung" height="max-h-[26rem]">
              <ul>
                {sessions.map((s) => (
                  <li key={s.slug} className="border-t border-ink/20 first:border-0">
                    <Link href={`/articles/${s.slug}`} className="press block py-3">
                      <span className="block font-bold leading-snug">{s.title}</span>
                      <span className="text-sm text-muted">{s.date}, juara {s.winner}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </ScrollBox>
          </section>
        ) : null}
      </div>
    </>
  );
}
