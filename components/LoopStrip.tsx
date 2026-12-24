"use client";

import { pic } from "@/lib/media";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Photo } from "./PhotoGallery";
import PlayPause from "./PlayPause";
import { useAutoplay } from "./useAutoplay";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Galeri geser tanpa ujung: foto di tengah berwarna, sisanya hitam-putih.
 *
 * Isinya dirender tiga kali dan posisinya dijaga di salinan tengah. Lompatan
 * baliknya nunggu geseran berhenti, karena di iPhone ngubah scrollLeft waktu
 * masih meluncur bikin geserannya mendadak berhenti.
 */
export default function LoopStrip({ photos, onOpen }: { photos: Photo[]; onOpen: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const idle = useRef(0);
  const [center, setCenter] = useState(0);
  const n = photos.length;
  const loop = n >= 3;
  const items = loop ? [...photos, ...photos, ...photos] : photos;

  function kids() {
    return box.current ? ([...box.current.children] as HTMLElement[]) : [];
  }

  /** scrollLeft yang bikin kartu ke-i pas di tengah. */
  function leftFor(i: number) {
    const el = box.current;
    const k = kids()[i];
    return el && k ? k.offsetLeft - el.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2 : 0;
  }

  function nearest() {
    const el = box.current;
    if (!el) return 0;
    const mid = el.offsetLeft + el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    kids().forEach((k, i) => {
      const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - mid);
      if (d < dist) [best, dist] = [i, d];
    });
    return best;
  }

  function recenter() {
    const el = box.current;
    const all = kids();
    if (!el || !loop || all.length < n * 2) return;
    const period = all[n].offsetLeft - all[0].offsetLeft;
    const i = nearest();
    if (i < n) el.scrollLeft += period;
    else if (i >= n * 2) el.scrollLeft -= period;
  }

  useIsoLayout(() => {
    if (box.current && loop) box.current.scrollLeft = leftFor(n);
    return () => {
      cancelAnimationFrame(frame.current);
      window.clearTimeout(idle.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, loop]);

  function onScroll() {
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(recenter, 140);
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      setCenter(nearest() % n);
    });
  }

  function step(dir: 1 | -1) {
    box.current?.scrollTo({ left: leftFor(nearest() + dir), behavior: "smooth" });
  }

  const play = useAutoplay(box, () => loop && step(1), 3200);

  const arrow = "grid h-11 w-11 place-items-center rounded-full bg-cream text-lg font-extrabold leading-none text-ink";

  return (
    <div {...play.hands}>
      <div ref={box} onScroll={onScroll} role="group" aria-label="Galeri foto, geser ke samping" className="loop-strip">
        {items.map((p, i) => {
          // Cuma salinan tengah yang kebaca screen reader dan kena Tab.
          const clone = loop && (i < n || i >= n * 2);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onOpen(i % n)}
              data-lit={i % n === center || undefined}
              aria-hidden={clone || undefined}
              tabIndex={clone ? -1 : undefined}
              aria-label={`Perbesar foto ${(i % n) + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...pic(p.src, "(min-width: 48rem) 20rem, 13rem")} alt="" loading="lazy" draggable={false} className="shimmer" />
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-center pl-14 gap-3">
        <button type="button" onClick={() => step(-1)} aria-label="Geser ke foto sebelumnya" className={arrow}>←</button>
        <span className="w-16 text-center text-sm font-bold tabular-nums text-muted">{center + 1} / {n}</span>
        <button type="button" onClick={() => step(1)} aria-label="Geser ke foto berikutnya" className={arrow}>→</button>
        <PlayPause on={play.on} onClick={play.toggle} className="text-muted" />
      </div>
    </div>
  );
}
