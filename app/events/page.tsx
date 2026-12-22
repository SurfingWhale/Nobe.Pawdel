import type { Metadata } from "next";
import EmptyState from "@/components/EmptyState";
import EventCard from "@/components/EventCard";
import PageHead from "@/components/PageHead";
import ScrollBox from "@/components/ScrollBox";
import { listEvents, splitEvents } from "@/lib/firestoreRest";
import { todayJakarta } from "@/lib/format";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Event",
  description: "Jadwal sesi main bareng, turnamen, dan event NOBE Pawdel Club. Daftar pakai akun Google.",
};

export default async function EventsPage() {
  const { upcoming, past } = splitEvents(await listEvents(), todayJakarta());
  return (
    <>
      <PageHead eyebrow="Jadwal club" title="Event" note="Pilih sesi, cek flyernya, terus daftar pakai akun Google. Link tiap event bisa langsung di-share ke grup WhatsApp." />
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 font-display text-2xl uppercase">Akan datang <span className="text-nobe">({upcoming.length})</span></h2>
          <ScrollBox label="Event yang akan datang">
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
      </section>
    </>
  );
}
