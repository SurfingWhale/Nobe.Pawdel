"use client";

import { collection, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { slugify } from "@/lib/format";
import { composeRecap, isRecapOf, swapResult, winnerText } from "@/lib/recap";
import { readStandings, type StandingRow } from "@/lib/standings";
import type { Article, ClubEvent } from "@/lib/types";
import { randomSuffix, revalidate, uploadImage } from "./adminApi";
import StandingsEditor from "./StandingsEditor";
import { Panel } from "./ui";

/**
 * Isi skor langsung dari event yang udah jalan. Hasilnya nempel di cerita recap
 * event itu: dibikinin kalau belum ada, diperbarui kalau udah ada.
 */
export default function ResultPanel({ event }: { event: ClubEvent }) {
  const [recap, setRecap] = useState<Article | null>(null);
  const [initial, setInitial] = useState<StandingRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;
    let live = true;
    Promise.all([getDocs(collection(db, "articles")), getDocs(collection(db, "events", event.slug, "participants"))])
      .then(([arts, people]) => {
        if (!live) return;
        const mine = arts.docs.map((d) => ({ ...(d.data() as Article), slug: d.id })).find((a) => isRecapOf(a, event)) ?? null;
        const saved = mine ? readStandings(mine.body) : [];
        setRecap(mine);
        setInitial(saved.length ? saved : people.docs.map((d) => ({ name: String(d.data().name ?? ""), played: "", won: "", points: "" })).filter((r) => r.name));
      })
      .catch((e) => {
        console.error("[hasil]", e);
        if (live) setMsg("Data hasil gagal dimuat. Refresh dan coba lagi.");
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.slug]);

  async function save(all: StandingRow[]) {
    if (!db || busy) return;
    const rows = all.filter((r) => r.name.trim());
    if (!rows.some((r) => Number(r.points.replace(",", ".")) > 0)) return setMsg("Poinnya belum diisi.");
    setBusy(true);
    setMsg("Nyimpen hasil…");
    try {
      const now = new Date().toISOString();
      let data: Article;
      if (recap) {
        // Baca ulang dulu, siapa tahu ceritanya barusan diedit di tab Cerita.
        const snap = await getDoc(doc(db, "articles", recap.slug));
        const cur = snap.exists() ? { ...(snap.data() as Article), slug: recap.slug } : recap;
        data = { ...cur, ...swapResult(cur, rows), published: true, publishedAt: cur.publishedAt || now, updatedAt: now };
      } else {
        const text = composeRecap({ event, mood: "", rows, moment: "", quote: "", quoteBy: "", photoIds: [] });
        let slug = slugify(text.title) || `recap-${randomSuffix()}`;
        if ((await getDoc(doc(db, "articles", slug))).exists()) slug = `${slug}-${randomSuffix()}`;
        let media = { coverId: "", ogId: "" };
        if (event.flyerId) {
          // Disalin, biar cover-nya gak ikut ilang kalau event-nya dihapus.
          const r = await fetch(`/media/${event.flyerId}`).catch(() => null);
          if (r?.ok) {
            const up = await uploadImage(db, new File([await r.blob()], "flyer.jpg", { type: "image/jpeg" }));
            media = { coverId: up.fullId, ogId: up.ogId };
          }
        }
        data = { slug, ...text, ...media, published: true, publishedAt: now, updatedAt: now };
      }
      await setDoc(doc(db, "articles", data.slug), data);
      await revalidate(["/", "/articles", `/articles/${data.slug}`]);
      setRecap(data);
      setMsg(`Hasilnya udah tayang di beranda dan Cerita.${data.body.includes(winnerText(rows)) ? "" : " Kalimat juaranya ditulis manual, cek lagi di tab Cerita."}`);
    } catch (e) {
      console.error(e);
      setMsg(`Gagal nyimpen: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Hasil main">
      {initial ? (
        <StandingsEditor
          title={recap?.published ? "Udah tayang. Salah angka? Ubah di sini." : "Isi poin akhirnya, juaranya ketahuan sendiri."}
          cta={busy ? "Nyimpen…" : recap?.published ? "Simpan perubahan" : "Tayangin hasil"}
          busy={busy}
          initial={initial}
          onSave={save}
        />
      ) : msg ? null : <p className="font-bold">Memuat pemain…</p>}
      {msg ? <p role="status" className="mt-3 font-bold text-nobe-deep">{msg}</p> : null}
      {recap?.published ? <a href={`/articles/${recap.slug}`} target="_blank" className="mt-2 inline-block min-h-10 py-2 text-sm font-bold underline">Lihat ceritanya</a> : null}
      <p className="mt-1 text-xs text-muted">Mau nambah foto atau momen seru? Lanjut edit ceritanya di tab Cerita.</p>
    </Panel>
  );
}
