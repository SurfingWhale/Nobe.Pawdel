"use client";

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { useEffect, useMemo, useRef, useState } from "react";
import ScrollBox from "@/components/ScrollBox";
import { db } from "@/lib/firebase";
import { dateParts, eventState, slugify, todayJakarta } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { ClubEvent } from "@/lib/types";
import { deleteMedia, randomSuffix, revalidate, uploadImage } from "./adminApi";
import ResultPanel from "./ResultPanel";
import { Btn, Field, inputCls, Panel } from "./ui";

type Draft = Omit<ClubEvent, "createdAt" | "updatedAt"> & { createdAt?: string };

const EMPTY: Draft = {
  slug: "",
  title: "",
  date: "",
  time: "",
  location: "",
  description: "",
  flyerId: "",
  ogId: "",
  flyerW: 0,
  flyerH: 0,
  quota: 0,
  status: "open",
};

type Contact = { uid: string; name: string; email: string; wa: string; joinedAt: Date | null };

export default function EventsAdmin({ create }: { create: number }) {
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [draft, setDraft] = useState<Draft>({ ...EMPTY, date: todayJakarta() });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(collection(db, "events"), (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as ClubEvent), slug: d.id }));
      list.sort((a, b) => b.date.localeCompare(a.date));
      setEvents(list);
    });
  }, []);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const isNew = !draft.slug;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  function startNew() {
    setDraft({ ...EMPTY, date: todayJakarta() });
    setFile(null);
    setMsg(null);
  }

  const formRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!create) return;
    // Draft baru yang lagi diketik jangan kehapus.
    if (!isNew) startNew();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [create]);

  function edit(e: ClubEvent) {
    setDraft({ ...e });
    setFile(null);
    setMsg(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    if (!draft.title.trim() || !draft.date) return setMsg("Judul dan tanggal wajib diisi.");
    if (isNew && !file) return setMsg("Upload flyer-nya dulu — flyer ini yang jadi banner dan preview WhatsApp.");
    setBusy(true);
    setMsg(null);
    try {
      let slug = draft.slug;
      if (isNew) {
        slug = `${slugify(draft.title) || "event"}-${draft.date.replaceAll("-", "")}`;
        if ((await getDoc(doc(db, "events", slug))).exists()) slug = `${slug}-${randomSuffix()}`;
      }
      let media = { flyerId: draft.flyerId, ogId: draft.ogId, flyerW: draft.flyerW, flyerH: draft.flyerH };
      const oldMedia = [draft.flyerId, draft.ogId];
      if (file) {
        setMsg("Ngecilin & nyimpen flyer…");
        const up = await uploadImage(db, file);
        media = { flyerId: up.fullId, ogId: up.ogId, flyerW: up.w, flyerH: up.h };
      }
      const now = new Date().toISOString();
      const data: ClubEvent = {
        slug,
        title: draft.title.trim().slice(0, 140),
        date: draft.date,
        time: draft.time.trim().slice(0, 40),
        location: draft.location.trim().slice(0, 160),
        description: draft.description.slice(0, 8000),
        ...media,
        quota: Math.max(0, Math.min(999, Math.floor(Number(draft.quota) || 0))),
        status: draft.status,
        createdAt: draft.createdAt || now,
        updatedAt: now,
      };
      await setDoc(doc(db, "events", slug), data);
      if (file && !isNew) await deleteMedia(db, oldMedia);
      await revalidate(["/", "/events", `/events/${slug}`]);
      setDraft(data);
      setFile(null);
      setMsg("Tersimpan. Halaman event-nya udah live dan siap di-share.");
    } catch (err) {
      console.error(err);
      setMsg(`Gagal nyimpen: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!db || isNew) return;
    if (!window.confirm(`Hapus event "${draft.title}" beserta daftar pesertanya? Gak bisa dibalikin.`)) return;
    setBusy(true);
    try {
      const batch = writeBatch(db);
      for (const sub of ["participants", "contacts"]) {
        const snap = await getDocs(collection(db, "events", draft.slug, sub));
        snap.docs.forEach((d) => batch.delete(d.ref));
      }
      await batch.commit();
      await deleteDoc(doc(db, "events", draft.slug));
      await deleteMedia(db, [draft.flyerId, draft.ogId]);
      await revalidate(["/", "/events", `/events/${draft.slug}`]);
      startNew();
      setMsg("Event dihapus.");
    } catch (err) {
      console.error(err);
      setMsg(`Gagal hapus: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const saved = events.find((e) => e.slug === draft.slug);
  const shareUrl = !isNew && typeof window !== "undefined" ? `${window.location.origin}/events/${draft.slug}` : "";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Panel title="Event" action={<Btn tone="ghost" onClick={startNew}>+ Baru</Btn>}>
        <ScrollBox label="Daftar event admin" height="h-64 lg:h-[34rem]">
          {events.length ? (
            <ul className="space-y-2">
              {events.map((e) => {
                const d = dateParts(e.date);
                const active = e.slug === draft.slug;
                return (
                  <li key={e.slug}>
                    <button
                      type="button"
                      onClick={() => edit(e)}
                      className={`flex w-full items-center gap-3 rounded-xl border border-ink/20 p-2 text-left ${active ? "bg-ball" : "bg-paper hover:bg-cream"}`}
                    >
                      <span className="w-12 shrink-0 text-center leading-none">
                        <span className="block font-varsity text-xl">{d.day}</span>
                        <span className="text-[0.6rem] font-extrabold">{d.month}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{e.title}</span>
                        <span className="block truncate text-xs text-muted">{eventState(e.date, e.time) === "done" ? "Selesai, tap buat isi hasil" : `${e.status === "open" ? "Buka" : "Tutup"} · ${e.location}`}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-2 text-sm text-muted">Belum ada event. Bikin yang pertama →</p>
          )}
        </ScrollBox>
      </Panel>

      <div ref={formRef} className="min-w-0 scroll-mt-24 space-y-6">
        {!isNew && saved && eventState(saved.date, saved.time) !== "soon" ? <ResultPanel key={saved.slug} event={saved} /> : null}
        <Panel title={isNew ? "Event baru" : "Edit event"}>
          <form onSubmit={save} className="grid grid-cols-1 gap-4 md:grid-cols-[14rem_1fr]">
            <div>
              <Field label="Flyer" hint="JPG/PNG, otomatis dikecilin">
                <div className="mx-auto aspect-[4/5] max-w-48 overflow-hidden rounded-2xl border-4 border-dashed border-ink bg-paper md:max-w-none">
                  {preview || draft.flyerId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview ?? mediaUrl(draft.flyerId)} alt="Pratinjau flyer" className="h-full w-full object-contain" />
                  ) : (
                    <div className="grid h-full place-items-center p-4 text-center text-sm text-muted">Pilih flyer — ini yang jadi banner event</div>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-2 file:border-ink file:bg-ball file:px-3 file:py-1 file:font-bold"
                />
              </Field>
            </div>
            <div className="grid min-w-0 grid-cols-1 content-start gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Judul">
                  <input className={inputCls} value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={140} required />
                </Field>
              </div>
              <Field label="Tanggal">
                <input type="date" className={`${inputCls} date-input`} value={draft.date} onChange={(e) => set("date", e.target.value)} required />
              </Field>
              <Field label="Jam">
                <input className={inputCls} value={draft.time} onChange={(e) => set("time", e.target.value)} placeholder="19:00 – 21:00" maxLength={40} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Lokasi">
                  <input className={inputCls} value={draft.location} onChange={(e) => set("location", e.target.value)} placeholder="Nama venue, kota" maxLength={160} />
                </Field>
              </div>
              <Field label="Kuota" hint="0 = gak dibatasi">
                <input type="number" min={0} max={999} className={inputCls} value={draft.quota} onChange={(e) => set("quota", Number(e.target.value))} />
              </Field>
              <Field label="Pendaftaran">
                <select className={inputCls} value={draft.status} onChange={(e) => set("status", e.target.value as Draft["status"])}>
                  <option value="open">Buka</option>
                  <option value="closed">Tutup</option>
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Detail" hint="**tebal**, - poin, ## judul">
                  <textarea className={`${inputCls} h-40`} value={draft.description} onChange={(e) => set("description", e.target.value)} />
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Btn type="submit" disabled={busy}>{busy ? "Nyimpen…" : isNew ? "Publish event" : "Simpan"}</Btn>
                {!isNew ? (
                  <>
                    <a href={`/events/${draft.slug}`} target="_blank" className="text-sm font-bold underline">Buka halaman</a>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`${draft.title}\n${shareUrl}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-nobe-deep underline"
                    >
                      Share ke WA
                    </a>
                    <Btn type="button" tone="danger" onClick={remove} disabled={busy} className="ml-auto">Hapus</Btn>
                  </>
                ) : null}
              </div>
              {msg ? <p className="font-bold text-nobe-deep sm:col-span-2" role="status">{msg}</p> : null}
            </div>
          </form>
        </Panel>
        {!isNew ? <Participants slug={draft.slug} quota={draft.quota} /> : null}
      </div>
    </div>
  );
}

function Participants({ slug, quota }: { slug: string; quota: number }) {
  const [rows, setRows] = useState<Contact[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, "events", slug, "contacts"), orderBy("joinedAt", "asc"));
    return onSnapshot(q, (snap) =>
      setRows(
        snap.docs.map((d) => {
          const v = d.data();
          return { uid: d.id, name: String(v.name ?? ""), email: String(v.email ?? ""), wa: String(v.wa ?? ""), joinedAt: v.joinedAt?.toDate?.() ?? null };
        }),
      ),
    );
  }, [slug]);

  const listText = useMemo(() => rows.map((r, i) => `${i + 1}. ${r.name}`).join("\n"), [rows]);

  async function kick(uid: string, name: string) {
    if (!db || !window.confirm(`Keluarin ${name} dari daftar?`)) return;
    const batch = writeBatch(db);
    batch.delete(doc(db, "events", slug, "participants", uid));
    batch.delete(doc(db, "events", slug, "contacts", uid));
    await batch.commit();
  }

  function waLink(n: string) {
    const digits = n.replace(/\D/g, "").replace(/^0/, "62");
    return digits ? `https://wa.me/${digits}` : null;
  }

  return (
    <Panel
      title={`Peserta (${rows.length}${quota ? `/${quota}` : ""})`}
      action={
        <Btn
          tone="ghost"
          disabled={!rows.length}
          onClick={async () => {
            await navigator.clipboard.writeText(listText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Disalin ✓" : "Salin daftar"}
        </Btn>
      }
    >
      <ScrollBox label="Peserta event" height="h-80">
        {rows.length ? (
          <ol className="divide-y-2 divide-ink/10">
            {rows.map((r, i) => {
              const wa = waLink(r.wa);
              return (
                <li key={r.uid} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                  <span className="w-6 text-right font-varsity text-muted">{i + 1}</span>
                  <span className="font-bold">{r.name}</span>
                  <span className="text-muted">{r.email}</span>
                  {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="font-bold text-nobe-deep underline">{r.wa}</a> : null}
                  <button type="button" onClick={() => kick(r.uid, r.name)} className="ml-auto text-xs font-bold text-red-700 underline">Keluarin</button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="p-2 text-sm text-muted">Belum ada yang daftar.</p>
        )}
      </ScrollBox>
    </Panel>
  );
}
