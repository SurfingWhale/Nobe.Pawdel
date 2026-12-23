"use client";

import { collection, getDocs, type Firestore } from "firebase/firestore";
import { useEffect, useState } from "react";
import { dateParts, todayJakarta } from "@/lib/format";
import { composeRecap, MOODS, type Mood } from "@/lib/recap";
import type { StandingRow } from "@/lib/standings";
import type { ClubEvent } from "@/lib/types";
import { uploadPhoto } from "./adminApi";
import StandingsEditor from "./StandingsEditor";
import { Btn, Field, inputCls } from "./ui";

export type RecapDraft = { title: string; excerpt: string; body: string; cover: File | null };

/** Tanya jawab singkat habis main; hasilnya jadi draft cerita yang siap diedit. */
export default function RecapForm({ db, onDone }: { db: Firestore; onDone: (d: RecapDraft) => void }) {
  const [events, setEvents] = useState<ClubEvent[] | null>(null);
  const [slug, setSlug] = useState("");
  const [names, setNames] = useState<string[]>([]);
  const [rows, setRows] = useState<StandingRow[]>([]);
  const [editRows, setEditRows] = useState(false);
  const [mood, setMood] = useState<Mood | "">("");
  const [moment, setMoment] = useState("");
  const [quote, setQuote] = useState("");
  const [quoteBy, setQuoteBy] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    getDocs(collection(db, "events"))
      .then((snap) => {
        const today = todayJakarta();
        const list = snap.docs
          .map((d) => ({ ...(d.data() as ClubEvent), slug: d.id }))
          .filter((e) => e.date <= today)
          .sort((a, b) => b.date.localeCompare(a.date));
        setEvents(list);
        setSlug(list[0]?.slug ?? "");
      })
      .catch((e) => {
        console.error("[recap] event", e);
        setMsg("Daftar event gagal dimuat. Refresh dan coba lagi.");
      });
  }, [db]);

  // Nama yang daftar langsung jadi baris klasemen, tinggal isi angkanya.
  useEffect(() => {
    setNames([]);
    setRows([]);
    setEditRows(false);
    if (!slug) return;
    let live = true;
    getDocs(collection(db, "events", slug, "participants"))
      .then((s) => live && setNames(s.docs.map((d) => String(d.data().name ?? "")).filter(Boolean)))
      .catch((e) => console.warn("[recap] peserta", e));
    return () => {
      live = false;
    };
  }, [db, slug]);

  const event = events?.find((e) => e.slug === slug);

  async function compose() {
    if (!event) return;
    setBusy(true);
    const photoIds: string[] = [];
    let failed = 0;
    for (const [i, f] of files.entries()) {
      setMsg(`Nyimpen foto ${i + 1} dari ${files.length}…`);
      try {
        photoIds.push(await uploadPhoto(db, f));
      } catch (e) {
        console.error(e);
        failed++;
      }
    }
    if (failed && !photoIds.length) {
      setBusy(false);
      return setMsg("Fotonya gagal disimpen. Coba lagi.");
    }
    // Cover: foto pertama. Kalau gak ada foto, pakai salinan flyer event-nya.
    let cover: File | null = files[0] ?? null;
    if (!cover && event.flyerId) {
      cover = await fetch(`/media/${event.flyerId}`)
        .then(async (r) => (r.ok ? new File([await r.blob()], "flyer.jpg", { type: "image/jpeg" }) : null))
        .catch(() => null);
    }
    setBusy(false);
    onDone({ ...composeRecap({ event, mood, rows, moment, quote, quoteBy, photoIds }), cover });
  }

  if (!events) return <p className="font-bold">{msg ?? "Memuat event…"}</p>;
  if (!events.length) return <p className="text-sm text-muted">Belum ada event yang udah jalan. Pakai “Tulis bebas” dulu.</p>;

  return (
    <div className="grid gap-4">
      <Field label="Event yang mana">
        <select className={inputCls} value={slug} onChange={(e) => setSlug(e.target.value)}>
          {events.map((e) => {
            const d = dateParts(e.date);
            return <option key={e.slug} value={e.slug}>{`${d.day} ${d.month} · ${e.title}`}</option>;
          })}
        </select>
      </Field>

      <div>
        <p className="mb-1 text-sm font-extrabold uppercase">Klasemen <span className="ml-1 text-xs font-normal normal-case text-muted">opsional</span></p>
        {editRows ? (
          <StandingsEditor
            key={slug}
            initial={rows.length ? rows : names.map((name) => ({ name, played: "", won: "", points: "" }))}
            onClose={() => setEditRows(false)}
            onSave={(r) => {
              setRows(r.filter((x) => x.name.trim()));
              setEditRows(false);
            }}
          />
        ) : (
          <button type="button" onClick={() => setEditRows(true)} className="min-h-11 w-full rounded-xl border border-ink/20 bg-paper px-3 py-2 text-left font-semibold">
            {rows.length ? `${rows.length} pemain. Tap buat ubah` : names.length ? `Isi skor (${names.length} nama udah keisi dari pendaftar)` : "Isi nama dan skor"}
          </button>
        )}
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-extrabold uppercase">Suasananya</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MOODS) as Mood[]).map((m) => (
            <button key={m} type="button" aria-pressed={mood === m} onClick={() => setMood(mood === m ? "" : m)} className={`min-h-10 rounded-full border border-ink/20 px-3 text-sm font-bold ${mood === m ? "bg-ball" : "bg-paper"}`}>
              {MOODS[m].label}
            </button>
          ))}
        </div>
      </fieldset>

      <Field label="Momen paling diinget" hint="opsional, bahasa sehari-hari aja">
        <textarea className={`${inputCls} h-24 font-normal`} maxLength={1500} value={moment} onChange={(e) => setMoment(e.target.value)} placeholder="Match terakhir sampai 20-20, terus…" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Kata pemain" hint="opsional">
          <input className={inputCls} maxLength={240} value={quote} onChange={(e) => setQuote(e.target.value)} />
        </Field>
        <Field label="Siapa yang ngomong">
          <input className={inputCls} maxLength={60} value={quoteBy} onChange={(e) => setQuoteBy(e.target.value)} />
        </Field>
      </div>

      <label className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-ink bg-paper px-3 text-center text-sm font-bold focus-within:ring-4 focus-within:ring-ball ${busy ? "pointer-events-none opacity-50" : ""}`}>
        {files.length ? `${files.length} foto dipilih. Tap buat ganti` : "Pilih foto buat cerita ini"}
        <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => setFiles([...(e.target.files ?? [])])} />
      </label>

      <Btn type="button" onClick={compose} disabled={busy || editRows || !event}>{busy ? "Nyusun…" : "Susun ceritanya"}</Btn>
      <p className="text-xs text-muted">{editRows ? "Pencet Masukin di klasemen dulu." : "Belum langsung tayang. Hasilnya bisa kamu baca dan edit dulu."}</p>
      {msg ? <p role="status" className="font-bold text-nobe-deep">{msg}</p> : null}
    </div>
  );
}
