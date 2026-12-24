"use client";

import { pic } from "@/lib/media";
import { useEffect, useRef, useState } from "react";
import LoopStrip from "./LoopStrip";

export type Photo = { src: string; caption: string };

/**
 * Foto di artikel. Di-tap = kebuka jadi pop-up: geser buat ganti foto, tutup
 * pakai tombol ✕, tap di luar foto, atau Esc. Pakai <dialog> bawaan browser,
 * jadi fokus keyboard dan tombol back Android udah diurus browser.
 */
export default function PhotoGallery({ photos, strip = false }: { photos: Photo[]; strip?: boolean }) {
  const many = photos.length > 1;
  const boxed = !strip && photos.length > 6;
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);

  // Halaman di belakang pop-up jangan ikut ke-scroll.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [open]);

  function show(i: number) {
    dialog.current?.showModal();
    setOpen(true);
    setAt(i);
    const t = track.current;
    if (t) t.scrollTo({ left: i * t.clientWidth, behavior: "instant" });
  }

  function go(i: number) {
    const t = track.current;
    const next = Math.max(0, Math.min(photos.length - 1, i));
    t?.scrollTo({ left: next * t.clientWidth, behavior: "smooth" });
  }

  const close = () => dialog.current?.close();
  const round = "grid h-12 w-12 place-items-center rounded-full border border-ink/15 bg-ball text-xl font-extrabold leading-none text-ink disabled:opacity-30";

  return (
    <>
      {strip ? <LoopStrip photos={photos} onOpen={show} /> : (
      /* Galeri panjang tetap di kotak tinggi tetap, scroll di dalam. */
      <div
        className={`photos ${many ? "photos-grid" : ""} ${boxed ? "photos-box scrollbox h-[34rem]" : ""}`}
        {...(boxed ? { role: "region", "aria-label": "Galeri foto", tabIndex: 0 } : {})}
      >
        {photos.map((p, i) => (
          <figure key={p.src}>
            <a
              href={p.src}
              aria-label={`Perbesar foto ${i + 1}`}
              onClick={(e) => {
                e.preventDefault();
                show(i);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...pic(p.src, many ? "(min-width: 48rem) 22rem, 46vw" : "(min-width: 48rem) 45rem, 92vw")} alt={p.caption || "Foto kegiatan"} loading="lazy" className="shimmer" />
            </a>
            {p.caption ? <figcaption>{p.caption}</figcaption> : null}
          </figure>
        ))}
      </div>
      )}

      <dialog
        ref={dialog}
        className="lightbox"
        aria-label="Foto"
        onClick={(e) => e.target === e.currentTarget && close()}
        onClose={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            go(at + (e.key === "ArrowRight" ? 1 : -1));
          }
        }}
      >
        <div
          ref={track}
          className="lightbox-track"
          onScroll={(e) => {
            const t = e.currentTarget;
            if (t.clientWidth) setAt(Math.round(t.scrollLeft / t.clientWidth));
          }}
        >
          {photos.map((p) => (
            // Tap di area kosong sekitar foto = tutup.
            <div key={p.src} className="lightbox-slide" onClick={(e) => e.target === e.currentTarget && close()}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {open ? <img src={p.src} alt={p.caption || "Foto kegiatan"} /> : null}
            </div>
          ))}
        </div>
        <button type="button" autoFocus onClick={close} aria-label="Tutup foto" className={`${round} lightbox-close`}>✕</button>
        <div className="lightbox-bar">
          {many ? <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Foto sebelumnya" className={round}>←</button> : null}
          <p className="text-center text-sm font-bold text-paper" aria-live="polite">
            {photos[at]?.caption ? <span className="block">{photos[at].caption}</span> : null}
            {many ? `${at + 1} / ${photos.length}` : null}
          </p>
          {many ? <button type="button" onClick={() => go(at + 1)} disabled={at === photos.length - 1} aria-label="Foto berikutnya" className={round}>→</button> : null}
        </div>
      </dialog>
    </>
  );
}
