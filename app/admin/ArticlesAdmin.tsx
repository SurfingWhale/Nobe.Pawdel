"use client";

import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import ScrollBox from "@/components/ScrollBox";
import { db } from "@/lib/firebase";
import { formatIsoDate, slugify } from "@/lib/format";
import { Markdown } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import type { Article } from "@/lib/types";
import { deleteMedia, randomSuffix, revalidate, uploadImage } from "./adminApi";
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

export default function ArticlesAdmin() {
  const [items, setItems] = useState<Article[]>([]);
  const [draft, setDraft] = useState<Article>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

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

  function startNew() {
    setDraft(EMPTY);
    setFile(null);
    setMsg(null);
  }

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
      await deleteMedia(db, [draft.coverId, draft.ogId]);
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
              <Field label="Isi" hint="## judul · **tebal** · - poin · > kutipan · [teks](https://link)">
                <textarea className={`${inputCls} h-72 font-normal`} value={draft.body} onChange={(e) => set("body", e.target.value)} required />
              </Field>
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
  );
}
