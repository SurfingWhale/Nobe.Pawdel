"use client";

import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from "firebase/firestore";
import { useEffect, useState } from "react";
import ScrollBox from "@/components/ScrollBox";
import { db } from "@/lib/firebase";
import { MAX_GALLERY, parseGallery, resolveHomePhotos } from "@/lib/homeSettings";
import { bodyMediaIds } from "@/lib/markdown";
import { mediaUrl, pic } from "@/lib/media";
import { deleteMedia, deleteUnused, revalidate, uploadPhoto } from "./adminApi";
import PhotoPicker from "./PhotoPicker";
import { Panel } from "./ui";

/** Drop foto = langsung tampil di galeri beranda. Gak ada artikel, gak ada tombol simpan. */
export default function PhotosAdmin({ dropped, onTaken }: { dropped: File[]; onTaken: () => void }) {
  const [gallery, setGallery] = useState<string[] | null | undefined>(undefined);
  const [fromArticles, setFromArticles] = useState<string[] | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;
    const fail = (e: Error) => {
      console.error("[galeri]", e);
      setMsg("Galeri gagal dimuat. Refresh dan coba lagi.");
    };
    const a = onSnapshot(doc(db, "settings", "gallery"), (s) => setGallery(parseGallery(s.data())), fail);
    const b = onSnapshot(collection(db, "articles"), (s) => {
      const list = s.docs.map((d) => d.data()).filter((x) => x.published);
      list.sort((x, y) => String(y.publishedAt).localeCompare(String(x.publishedAt)));
      setFromArticles([...new Set(list.flatMap((x) => bodyMediaIds(String(x.body ?? ""))))]);
    }, fail);
    return () => {
      a();
      b();
    };
  }, []);

  const ready = gallery !== undefined && fromArticles !== null;
  const photos = ready ? resolveHomePhotos([], gallery, fromArticles).photos : [];

  /** Ubah isi galeri dari data terbaru di server, biar dua admin gak saling nimpa. */
  async function change(fn: (now: string[]) => string[]) {
    const ref = doc(db!, "settings", "gallery");
    await runTransaction(db!, async (tx) => {
      const now = parseGallery((await tx.get(ref)).data()) ?? photos;
      const next = fn(now);
      if (next.length > MAX_GALLERY) throw new Error("penuh");
      tx.set(ref, { photos: next, updatedAt: serverTimestamp() });
    });
  }

  async function run(fn: (now: string[]) => string[], done: string) {
    setBusy(true);
    try {
      await change(fn);
      await revalidate(["/"]);
      setMsg(done);
      return true;
    } catch (e) {
      console.error(e);
      setMsg((e as Error).message === "penuh" ? `Galeri penuh (${MAX_GALLERY}). Hapus yang lama dulu.` : "Gagal nyimpen. Coba lagi.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function upload(files: File[]) {
    if (!db || !files.length) return;
    setBusy(true);
    let done = 0;
    let failed = 0;
    let full = false;
    for (const [i, f] of files.entries()) {
      setMsg(`Naikin foto ${i + 1} dari ${files.length}… jangan ditutup dulu.`);
      let id = "";
      try {
        id = await uploadPhoto(db, f);
        const at = done;
        await change((now) => [...now.slice(0, at), id, ...now.slice(at)]);
        done++;
      } catch (e) {
        console.error(e);
        if (id) await deleteMedia(db, [id]);
        if ((e as Error).message === "penuh") {
          full = true;
          break;
        }
        failed++;
      }
    }
    await revalidate(["/"]);
    setBusy(false);
    setMsg(
      `${done} foto udah tayang di beranda.${failed ? ` ${failed} gagal, coba lagi.` : ""}${full ? ` Galeri penuh (${MAX_GALLERY}), hapus yang lama dulu.` : ""}`,
    );
  }

  // Foto yang dipilih lewat tombol "+ Foto" di atas.
  useEffect(() => {
    if (!ready || !dropped.length || busy) return;
    onTaken();
    void upload(dropped);
  }, [ready, dropped, busy]);

  async function remove(id: string) {
    if (!window.confirm("Copot foto ini dari galeri?")) return;
    if (await run((now) => now.filter((p) => p !== id), "Foto dicopot dari galeri.")) await deleteUnused(db!, [id]);
  }

  const move = (id: string, to: "first" | -1 | 1) =>
    run((now) => {
      const i = now.indexOf(id);
      if (i < 0) return now;
      const next = now.filter((p) => p !== id);
      next.splice(to === "first" ? 0 : Math.max(0, i + to), 0, id);
      return next;
    }, "Urutan tersimpan.");

  const act = "grid h-9 flex-1 place-items-center text-sm font-extrabold disabled:opacity-25";

  return (
    <Panel
      title={`Galeri (${photos.length})`}
      action={<button type="button" disabled={!ready || busy} onClick={() => setPicking(true)} className="min-h-10 rounded-full border border-ink/20 bg-paper px-4 text-sm font-extrabold disabled:opacity-50">Ambil dari cerita</button>}
    >
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (ready && !busy) void upload([...e.dataTransfer.files].filter((f) => f.type.startsWith("image/")));
        }}
        className={`mb-3 flex min-h-20 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink bg-ball p-3 text-center focus-within:ring-4 focus-within:ring-nobe ${busy || !ready ? "pointer-events-none opacity-50" : ""}`}
      >
        <span className="font-extrabold">Drop foto di sini</span>
        <span className="text-xs">Bisa banyak sekaligus, langsung tayang</span>
        <input
          type="file" accept="image/*" multiple disabled={busy || !ready} className="sr-only"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void upload(files);
          }}
        />
      </label>
      <p role="status" className="mb-2 min-h-5 text-sm font-bold text-nobe-deep">{msg ?? (ready ? "" : "Memuat…")}</p>
      <ScrollBox label="Foto galeri beranda">
        {photos.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((id, i) => (
              <li key={id} className="overflow-hidden rounded-xl border border-ink/20 bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...pic(mediaUrl(id), "10rem")} alt={`Foto galeri ${i + 1}`} loading="lazy" className="aspect-square w-full object-cover" />
                <div className="flex divide-x-2 divide-ink/15 border-t-2 border-ink">
                  <button type="button" className={act} disabled={busy || i === 0} onClick={() => move(id, "first")} aria-label={`Taruh foto ${i + 1} paling depan`}>⇤</button>
                  <button type="button" className={act} disabled={busy || i === 0} onClick={() => move(id, -1)} aria-label={`Majuin foto ${i + 1}`}>←</button>
                  <button type="button" className={act} disabled={busy || i === photos.length - 1} onClick={() => move(id, 1)} aria-label={`Mundurin foto ${i + 1}`}>→</button>
                  <button type="button" className={`${act} text-red-700`} disabled={busy} onClick={() => remove(id)} aria-label={`Copot foto ${i + 1}`}>✕</button>
                </div>
              </li>
            ))}
          </ul>
        ) : ready ? <p className="p-2 text-sm text-muted">Belum ada foto.</p> : null}
      </ScrollBox>
      <p className="mt-2 text-xs text-muted">Galeri tampil di beranda kalau isinya minimal 3 foto. Maksimal {MAX_GALLERY}.</p>
      {picking ? (
        <PhotoPicker
          title="Tap foto buat masukin ke galeri"
          ids={(fromArticles ?? []).filter((id) => !photos.includes(id))}
          selected={[]}
          onPick={(id) => !busy && void run((now) => (now.includes(id) ? now : [id, ...now]), "Foto masuk galeri.")}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </Panel>
  );
}
