"use client";

import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import ScrollBox from "@/components/ScrollBox";
import { db } from "@/lib/firebase";
import { formatIsoDate, slugify } from "@/lib/format";
import { bodyMediaIds, Markdown } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { putStandings, readStandings } from "@/lib/standings";
import type { Article } from "@/lib/types";
import { deleteMedia, randomSuffix, revalidate, uploadImage, uploadPhoto } from "./adminApi";
import StandingsEditor from "./StandingsEditor";
import { Btn, Field, inputCls, Panel } from "./ui";

const EMPTY: Article = {
  slug: "",
  title: "",
  excerpt: "",
  body: "",
  coverId: "",
  ogId: "",
  published: true,
  publishedAt: "",
  updatedAt: "",
};

export default function ArticlesAdmin({ create }: { create: number }) {
  const [items, setItems] = useState<Article[]>([]);
  const [draft, setDraft] = useState<Article>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [standings, setStandings] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(collection(db, "articles"), (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as Article), slug: d.id }));
      list.sort((a, b) => (b.publishedAt || b.updatedAt).localeCompare(a.publishedAt || a.updatedAt));
      setItems(list);
    });
  }, []);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const isNew = !draft.slug;
  const set = <K extends keyof Article>(k: K, v: Article[K]) => setDraft((d) => ({ ...d, [k]: v }));

  /** Upload foto-foto terus selipin di posisi kursor (atau di akhir). */
  async function addPhotos(files: File[]) {
    if (!db || !files.length) return;
    const at = bodyRef.current?.selectionStart || draft.body.length;
    setBusy(true);
    const ids: string[] = [];
    let failed = 0;
    for (const [i, f] of files.entries()) {
      setMsg(`Nyimpen foto ${i + 1} dari ${files.length}…`);
      try {
        ids.push(await uploadPhoto(db, f));
      } catch (err) {
        console.error(err);
        failed++;
      }
    }
    if (ids.length) {
      const block = ids.map((id) => `![](/media/${id})`).join("\n");
      setDraft((d) => ({
        ...d,
        body: `${d.body.slice(0, at).trimEnd()}\n\n${block}\n\n${d.body.slice(at).trimStart()}`.trimStart(),
      }));
    }
    setBusy(false);
    setMsg(
      `${ids.length} foto masuk ke isi artikel.${failed ? ` ${failed} foto gagal, coba lagi.` : ""} Jangan lupa pencet ${isNew ? "Publish" : "Simpan"}.`,
    );
  }

  function startNew() {
    setStandings(false);
    setDraft(EMPTY);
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

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    if (!draft.title.trim() || !draft.body.trim()) return setMsg("Judul dan isi wajib diisi.");
    setBusy(true);
    setMsg(null);
    try {
      let slug = draft.slug;
      if (isNew) {
        slug = slugify(draft.title) || `artikel-${randomSuffix()}`;
        if ((await getDoc(doc(db, "articles", slug))).exists()) slug = `${slug}-${randomSuffix()}`;
      }
      let media = { coverId: draft.coverId, ogId: draft.ogId };
      const old = [draft.coverId, draft.ogId];
      if (file) {
        const up = await uploadImage(db, file);
        media = { coverId: up.fullId, ogId: up.ogId };
      }
      const now = new Date().toISOString();
      const before = bodyMediaIds(items.find((a) => a.slug === slug)?.body ?? "");
      const data: Article = {
        slug,
        title: draft.title.trim().slice(0, 160),
        excerpt: draft.excerpt.trim().slice(0, 300),
        body: draft.body.slice(0, 60000),
        ...media,
        published: draft.published,
        publishedAt: draft.publishedAt || (draft.published ? now : ""),
        updatedAt: now,
      };
      await setDoc(doc(db, "articles", slug), data);
      if (file && !isNew) await deleteMedia(db, old);
      const kept = bodyMediaIds(data.body);
      await deleteMedia(db, before.filter((id) => !kept.includes(id)));
      await revalidate(["/", "/articles", `/articles/${slug}`]);
      setDraft(data);
      setFile(null);
      setMsg(data.published ? "Tersimpan dan tayang." : "Tersimpan sebagai draft (belum tayang).");
    } catch (err) {
      console.error(err);
      setMsg(`Gagal nyimpen: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!db || isNew) return;
    if (!window.confirm(`Hapus artikel "${draft.title}"? Gak bisa dibalikin.`)) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "articles", draft.slug));
      const saved = items.find((a) => a.slug === draft.slug)?.body ?? "";
      await deleteMedia(db, [draft.coverId, draft.ogId, ...new Set([...bodyMediaIds(saved), ...bodyMediaIds(draft.body)])]);
      await revalidate(["/", "/articles", `/articles/${draft.slug}`]);
      startNew();
      setMsg("Artikel dihapus.");
    } catch (err) {
      setMsg(`Gagal hapus: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <Panel title="Artikel" action={<Btn tone="ghost" onClick={startNew}>+ Baru</Btn>}>
        <ScrollBox label="Daftar artikel admin">
          {items.length ? (
            <ul className="space-y-2">
              {items.map((a) => (
                <li key={a.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      setStandings(false);
                      setDraft(a);
                      setFile(null);
                      setMsg(null);
                    }}
                    className={`w-full rounded-xl border-2 border-ink p-3 text-left ${a.slug === draft.slug ? "bg-ball" : "bg-paper hover:bg-cream"}`}
                  >
                    <span className="block truncate font-bold">{a.title}</span>
                    <span className="text-xs text-muted">
                      {a.published ? `Tayang · ${formatIsoDate(a.publishedAt)}` : "Draft"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-2 text-sm text-muted">Belum ada artikel.</p>
          )}
        </ScrollBox>
      </Panel>

      <div ref={formRef} className="min-w-0 scroll-mt-24">
      <Panel
        title={isNew ? "Artikel baru" : "Edit artikel"}
        action={<Btn tone="ghost" type="button" onClick={() => setShowPreview((v) => !v)}>{showPreview ? "Tulis" : "Pratinjau"}</Btn>}
      >
        {showPreview ? (
          <div className="scrollbox h-[34rem] rounded-2xl border-4 border-ink bg-paper p-5">
            <h1 className="font-display text-3xl uppercase">{draft.title || "Judul artikel"}</h1>
            {draft.excerpt ? <p className="mt-2 font-semibold text-muted">{draft.excerpt}</p> : null}
            <div className="prose-nobe mt-6"><Markdown source={draft.body || "Isi artikel…"} /></div>
          </div>
        ) : (
          <form onSubmit={save} className="grid gap-4">
            <Field label="Judul">
              <input className={inputCls} value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={160} required />
            </Field>
            <Field label="Ringkasan" hint="muncul di kartu & preview link">
              <input className={inputCls} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} maxLength={300} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
              <Field label="Cover" hint="opsional">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl border-4 border-dashed border-ink bg-paper">
                  {preview || draft.coverId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview ?? mediaUrl(draft.coverId)} alt="Pratinjau cover" className="h-full w-full object-cover" />
                  ) : (
                    <div className="varsity-stripes h-full w-full opacity-60" />
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-2 file:border-ink file:bg-ball file:px-3 file:py-1 file:font-bold"
                />
              </Field>
              <div className="space-y-3">
              <Field label="Isi" hint="## judul · **tebal** · - poin · > kutipan · [teks](https://link)">
                <textarea ref={bodyRef} className={`${inputCls} h-72 font-normal`} value={draft.body} onChange={(e) => set("body", e.target.value)} required />
              </Field>
              <div className="flex flex-wrap items-center gap-2">
                <label className={`cursor-pointer rounded-full border-4 border-ink bg-ball px-4 py-1.5 text-sm font-extrabold uppercase block-shadow-sm focus-within:ring-4 focus-within:ring-ball ${busy ? "pointer-events-none opacity-50" : ""}`}>
                  + Foto
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={busy}
                    className="sr-only"
                    onChange={(e) => {
                      const files = [...(e.target.files ?? [])];
                      e.target.value = "";
                      void addPhotos(files);
                    }}
                  />
                </label>
                <Btn type="button" tone="ghost" disabled={busy} onClick={() => setStandings((v) => !v)}>Klasemen</Btn>
                <span className="text-xs text-muted">Foto bisa pilih banyak sekaligus. Keterangan foto ditulis di dalam [ ].</span>
              </div>
              {standings ? (
                <StandingsEditor
                  initial={readStandings(draft.body)}
                  onClose={() => setStandings(false)}
                  onSave={(rows) => {
                    set("body", putStandings(draft.body, rows));
                    setStandings(false);
                    setMsg("Klasemen masuk ke isi artikel. Cek di Pratinjau, terus simpan.");
                  }}
                />
              ) : null}
              </div>
            </div>
            <label className="flex items-center gap-2 font-bold">
              <input type="checkbox" checked={draft.published} onChange={(e) => set("published", e.target.checked)} className="h-5 w-5 accent-[#109b58]" />
              Tayangkan di situs
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Btn type="submit" disabled={busy}>{busy ? "Nyimpen…" : isNew ? "Publish" : "Simpan"}</Btn>
              {!isNew && draft.published ? (
                <a href={`/articles/${draft.slug}`} target="_blank" className="text-sm font-bold underline">Buka halaman</a>
              ) : null}
              {!isNew ? <Btn type="button" tone="danger" onClick={remove} disabled={busy} className="ml-auto">Hapus</Btn> : null}
            </div>
            {msg ? <p className="font-bold text-nobe-deep" role="status">{msg}</p> : null}
          </form>
        )}
      </Panel>
      </div>
    </div>
  );
}
