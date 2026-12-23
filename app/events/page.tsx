import type { Metadata } from "next";
import EmptyState from "@/components/EmptyState";
import EventCard from "@/components/EventCard";
import PageHead from "@/components/PageHead";
import ScrollBox from "@/components/ScrollBox";
import { listEvents, splitEvents } from "@/lib/firestoreRest";
import ShareButtons from "@/components/ShareButtons";
import { todayJakarta } from "@/lib/format";
import { catalogImage, FORMATS } from "@/lib/share";
import { SITE_URL } from "@/lib/site";

export const revalidate = 60;

const description = "Jadwal sesi main bareng, turnamen, dan event NOBE Pawdel Club. Daftar pakai akun Google.";
const url = `${SITE_URL}/events`;

export async function generateMetadata(): Promise<Metadata> {
  const today = todayJakarta();
  const { upcoming } = splitEvents(await listEvents());
  const title = "Jadwal Event NOBE Pawdel Club";
  const image = `${SITE_URL}${catalogImage(upcoming, today, "og")}`;
  return {
    title: "Event",
    description,
    alternates: { canonical: "/events" },
    openGraph: { type: "website", title, description, url, images: [{ url: image, width: FORMATS.og.w, height: FORMATS.og.h, type: "image/jpeg", alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function EventsPage() {
  const { upcoming, past } = splitEvents(await listEvents());
  const today = todayJakarta();
  return (
    <>
      <PageHead eyebrow="Jadwal club" title="Event" note="Pilih sesi, cek flyernya, terus daftar pakai akun Google. Link tiap event bisa langsung di-share ke grup WhatsApp." />
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 font-display text-2xl uppercase">Akan datang <span className="text-nobe">({upcoming.length})</span></h2>
          <ScrollBox label="Event yang akan datang" height={upcoming.length ? undefined : "h-56"}>
            {upcoming.length ? (
              <ul className="space-y-3">
                {upcoming.map((e) => (
                  <li key={e.slug}><EventCard event={e} /></li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Belum ada jadwal" note="Sesi berikutnya lagi disiapin. Cek lagi sebentar ya." />
            )}
          </ScrollBox>
        </div>
        <div>
          <h2 className="mb-4 font-display text-2xl uppercase">Sudah lewat <span className="text-muted">({past.length})</span></h2>
          <ScrollBox label="Event yang sudah lewat">
            {past.length ? (
              <ul className="space-y-3">
                {past.map((e) => (
                  <li key={e.slug}><EventCard event={e} past /></li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Masih kosong" note="Event yang udah selesai bakal kearsip di sini." />
            )}
          </ScrollBox>
        </div>
        <div className="rounded-3xl border border-ink/15 bg-nobe p-6 lg:col-span-2">
          <p className="mb-4 font-display text-2xl uppercase text-paper">Share jadwalnya</p>
          <ShareButtons url={url} text="Jadwal event NOBE Pawdel Club. Pilih sesi dan daftar di sini:" name="jadwal" banners={{ story: catalogImage(upcoming, today, "story"), feed: catalogImage(upcoming, today, "feed") }} />
        </div>
      </section>
    </>
  );
}
