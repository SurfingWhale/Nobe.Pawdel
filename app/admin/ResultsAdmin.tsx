"use client";

import { collection, onSnapshot } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import ScrollBox from "@/components/ScrollBox";
import { db } from "@/lib/firebase";
import { dateParts, eventState } from "@/lib/format";
import { isRecapOf } from "@/lib/recap";
import { readStandings } from "@/lib/standings";
import type { Article, ClubEvent } from "@/lib/types";
import ResultPanel from "./ResultPanel";
import { Panel } from "./ui";

/** Tab Hasil: pilih event yang udah mulai, terus isi skornya. */
export default function ResultsAdmin() {
  const [events, setEvents] = useState<ClubEvent[] | null>(null);
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [picked, setPicked] = useState("");
  const [failed, setFailed] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!db) return;
    const fail = (e: Error) => {
      console.error("[hasil]", e);
      setFailed(true);
    };
    const stops = [
      onSnapshot(collection(db, "events"), (s) => setEvents(s.docs.map((d) => ({ ...(d.data() as ClubEvent), slug: d.id }))), fail),
      onSnapshot(collection(db, "articles"), (s) => setArticles(s.docs.map((d) => ({ ...(d.data() as Article), slug: d.id }))), fail),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);

  if (failed) return <p role="alert" className="font-bold text-red-700">Daftar event gagal dimuat. Refresh dan coba lagi.</p>;
  if (!events || !articles) return <p className="font-bold">Memuat event…</p>;

  const played = events.filter((e) => eventState(e.date, e.time) !== "soon").sort((a, b) => b.date.localeCompare(a.date));
  // Tanpa pilihan, langsung buka event yang terakhir main.
  const current = played.find((e) => e.slug === picked) ?? played[0];

  function status(e: ClubEvent) {
    const recap = articles!.find((a) => isRecapOf(a, e));
    const first = recap ? readStandings(recap.body)[0] : undefined;
    if (!first) return "Belum ada hasil";
    return `Juara ${first.name}, ${first.points} poin${recap!.published ? "" : " (belum tayang)"}`;
  }

  if (!current) return <Panel title="Hasil main"><p className="text-sm text-muted">Belum ada event yang jalan. Skor bisa diisi begitu event-nya mulai.</p></Panel>;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Panel title="Pilih event">
        <ScrollBox label="Event yang udah jalan" height="h-48 lg:h-[34rem]">
          <ul className="space-y-2">
            {played.map((e) => {
              const d = dateParts(e.date);
              const active = e.slug === current.slug;
              return (
                <li key={e.slug}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setPicked(e.slug);
                      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border border-ink/20 p-2 text-left ${active ? "bg-ball" : "bg-paper hover:bg-cream"}`}
                  >
                    <span className="w-12 shrink-0 text-center leading-none">
                      <span className="block font-varsity text-xl">{d.day}</span>
                      <span className="text-[0.6rem] font-extrabold">{d.month}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{e.title}</span>
                      <span className="block truncate text-xs text-muted">{status(e)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </ScrollBox>
      </Panel>
      <div ref={panelRef} className="min-w-0 scroll-mt-24">
        <ResultPanel key={current.slug} event={current} />
      </div>
    </div>
  );
}
