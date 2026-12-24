"use client";

import ScrollBox from "@/components/ScrollBox";
import { mediaUrl, pic } from "@/lib/media";
import { Btn } from "./ui";

/** Pop-up milih foto yang udah ada. Tap foto = pilih atau lepas. */
export default function PhotoPicker({ title, ids, selected, onPick, onClose, children }: {
  title: string;
  ids: string[];
  selected: string[];
  onPick: (id: string) => void;
  onClose: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[60] grid place-items-center bg-ink/70 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-3xl border border-ink/15 bg-cream p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-extrabold">{title}</p>
          <Btn type="button" tone="ghost" onClick={onClose}>Selesai</Btn>
        </div>
        <ScrollBox label="Pilihan foto" height="h-[24rem]">
          {ids.length || children ? (
            <div className="grid grid-cols-3 gap-2">
              {children}
              {ids.map((id, i) => {
                const on = selected.includes(id);
                return (
                  <button key={id} type="button" onClick={() => onPick(id)} aria-pressed={on} aria-label={`Pilih foto ${i + 1}`} className={`relative overflow-hidden rounded-xl border-4 ${on ? "border-nobe" : "border-transparent"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img {...pic(mediaUrl(id), "10rem")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                    {on ? <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-nobe text-sm font-bold text-paper">✓</span> : null}
                  </button>
                );
              })}
            </div>
          ) : <p className="p-2 text-sm text-muted">Semua foto dari cerita udah masuk galeri.</p>}
        </ScrollBox>
      </div>
    </div>
  );
}
