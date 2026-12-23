"use client";

import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import {
  DEFAULT_INTRO, HOME_SECTIONS, parseGallery, parseHomeSettings, resolveHomePhotos, type HomeSettings,
} from "@/lib/homeSettings";
import { bodyMediaIds } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { deleteUnused, revalidate } from "./adminApi";
import PhotoPicker from "./PhotoPicker";
import { Btn, Field, inputCls, Panel } from "./ui";

const CARD_NAMES = ["Main bareng", "Naik level", "Nongkrong club"];

/** Susunan beranda: urutan section, teks pembuka, foto kartu club. */
export default function HomeAdmin() {
  const [s, setS] = useState<HomeSettings | null>(null);
  const [saved, setSaved] = useState<HomeSettings | null>(null);
  const [gallery, setGallery] = useState<string[] | null>(null);
  const [articlePhotos, setArticlePhotos] = useState<string[]>([]);
  const [picking, setPicking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;
    void Promise.all([getDoc(doc(db, "settings", "home")), getDoc(doc(db, "settings", "gallery")), getDocs(collection(db, "articles"))])
      .then(([home, gal, arts]) => {
        const list = arts.docs.map((d) => d.data()).filter((a) => a.published)
          .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
        const now = parseHomeSettings(home.data());
        setArticlePhotos([...new Set(list.flatMap((a) => bodyMediaIds(String(a.body ?? ""))))]);
        setGallery(parseGallery(gal.data()));
        setSaved(now);
        setS(now);
      })
      .catch((e) => {
        console.error("[beranda]", e);
        setMsg("Pengaturan beranda gagal dimuat. Refresh dan coba lagi.");
      });
  }, []);

  if (!s || !saved) return <p className="font-bold">{msg ?? "Memuat…"}</p>;

  const patch = (p: Partial<HomeSettings>) => {
    setS({ ...s, ...p });
    setMsg("Ada perubahan yang belum disimpan.");
  };
  const shown = resolveHomePhotos(s.cards, gallery, articlePhotos);
  const pool = [...new Set([...shown.photos, ...articlePhotos, ...s.cards.filter(Boolean)])];

  function move(i: number, by: -1 | 1) {
    const order = [...s!.order];
    [order[i], order[i + by]] = [order[i + by], order[i]];
    patch({ order });
  }

  async function save() {
    if (!db || !s || !saved) return;
    setBusy(true);
    setMsg("Nyimpen…");
    try {
      const data = parseHomeSettings(s);
      await setDoc(doc(db, "settings", "home"), { ...data, updatedAt: serverTimestamp() });
      await deleteUnused(db, saved.cards.filter((id) => id && !data.cards.includes(id)));
      await revalidate(["/"]);
      setSaved(data);
      setMsg("Tersimpan dan tayang di beranda.");
    } catch (e) {
      console.error(e);
      setMsg("Gagal nyimpen. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  const arrow = "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/20 bg-paper font-extrabold disabled:opacity-25";

  return (
    <div className="grid grid-cols-1 gap-6 pb-20 lg:grid-cols-2">
      <Panel title="Urutan beranda">
        <p className="mb-2 text-xs text-muted">Pembuka dan next match selalu paling atas. Sisanya bebas kamu susun.</p>
        <ol className="space-y-2">
          {s.order.map((k, i) => {
            const on = !s.hidden.includes(k);
            return (
              <li key={k} className="flex items-center gap-2 rounded-xl border border-ink/20 bg-paper p-1.5 pl-3">
                <label className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-3 font-bold">
                  <input
                    type="checkbox" className="h-6 w-6 shrink-0 accent-[#109b58]" checked={on}
                    onChange={(e) => patch({ hidden: e.target.checked ? s.hidden.filter((h) => h !== k) : [...s.hidden, k] })}
                  />
                  <span className={on ? "" : "text-muted line-through"}>{HOME_SECTIONS[k]}</span>
                </label>
                <button type="button" className={arrow} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Naikin ${HOME_SECTIONS[k]}`}>↑</button>
                <button type="button" className={arrow} disabled={i === s.order.length - 1} onClick={() => move(i, 1)} aria-label={`Turunin ${HOME_SECTIONS[k]}`}>↓</button>
              </li>
            );
          })}
        </ol>
      </Panel>

      <Panel title="Teks & foto kartu">
        <div className="grid gap-5">
          <Field label="Teks pembuka" hint="kosongin buat balik ke bawaan">
            <textarea className={`${inputCls} h-28`} maxLength={240} value={s.intro} placeholder={DEFAULT_INTRO} onChange={(e) => patch({ intro: e.target.value })} />
          </Field>
          <div>
            <p className="mb-2 text-sm font-extrabold uppercase">Foto kartu club</p>
            <div className="grid grid-cols-3 gap-2">
              {CARD_NAMES.map((name, i) => (
                <button key={name} type="button" onClick={() => setPicking(i)} aria-label={`Ganti foto ${name}`} className="min-w-0 text-left">
                  {shown.cards[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaUrl(shown.cards[i])} alt="" className="aspect-[4/3] w-full rounded-xl border border-ink/20 object-cover" />
                  ) : <span className="block aspect-[4/3] rounded-xl border-2 border-dashed border-ink" />}
                  <span className="mt-1 block text-xs font-bold leading-tight">{name}</span>
                  <span className="text-xs text-muted">{s.cards[i] ? "Pilihan kamu" : "Otomatis"}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      {/* Nempel di bawah layar, jadi gak perlu nyari tombol simpan. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-paper px-4 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p role="status" className="min-w-0 text-sm font-bold text-nobe-deep">{msg}</p>
          <Btn type="button" onClick={save} disabled={busy} className="shrink-0">{busy ? "Tunggu…" : "Simpan"}</Btn>
        </div>
      </div>

      {picking !== null ? (
        <PhotoPicker
          title={`Foto buat "${CARD_NAMES[picking]}"`}
          ids={pool}
          selected={[s.cards[picking]]}
          onPick={(id) => {
            patch({ cards: s.cards.map((c, i) => (i === picking ? id : c)) });
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        >
          <button type="button" onClick={() => { patch({ cards: s.cards.map((c, i) => (i === picking ? "" : c)) }); setPicking(null); }} className="aspect-square rounded-xl border-2 border-dashed border-ink text-sm font-bold">Otomatis</button>
        </PhotoPicker>
      ) : null}
    </div>
  );
}
