import Link from "next/link";
import { dateParts } from "@/lib/format";
import { mediaUrl, pic } from "@/lib/media";
import type { ClubEvent } from "@/lib/types";

export default function EventCard({ event, past = false }: { event: ClubEvent; past?: boolean }) {
  const d = dateParts(event.date);
  const closed = event.status === "closed";
  return (
    <Link
      href={`/events/${event.slug}`}
      className={`group grid grid-cols-[6.5rem_1fr] gap-4 rounded-2xl border border-ink/15 bg-paper p-3 transition-transform hover:-translate-y-0.5 sm:grid-cols-[8rem_1fr] ${past ? "opacity-70" : ""}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-ink/20 bg-nobe">
        {event.flyerId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            {...pic(mediaUrl(event.flyerId), "8rem")}
            alt={`Flyer ${event.title}`}
            loading="lazy"
            className="shimmer h-full w-full bg-cream object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center font-display text-3xl text-paper">N</div>
        )}
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-lg border border-ink/20 bg-ball px-2 py-1 text-center leading-none">
            <div className="font-varsity text-2xl">{d.day}</div>
            <div className="text-[0.6rem] font-extrabold tracking-widest">{d.month}</div>
          </div>
          <div className="min-w-0">
            <h3 className="line-clamp-2 break-words title text-base group-hover:text-nobe-deep sm:text-xl">
              {event.title}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {d.weekday}
              {event.time ? ` · ${event.time}` : ""}
            </p>
          </div>
        </div>
        <p className="mt-2 line-clamp-1 text-sm font-semibold">{event.location}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span
            className={`whitespace-nowrap rounded-full px-3 py-1 text-[0.65rem] font-extrabold uppercase tracking-widest ${
              past ? "bg-muted/20 text-muted" : closed ? "bg-ink text-paper" : "bg-nobe text-paper"
            }`}
          >
            {past ? "Selesai" : closed ? "Pendaftaran tutup" : "Buka pendaftaran"}
          </span>
          <span className="hidden text-sm font-extrabold uppercase text-nobe sm:inline">Lihat →</span>
        </div>
      </div>
    </Link>
  );
}
