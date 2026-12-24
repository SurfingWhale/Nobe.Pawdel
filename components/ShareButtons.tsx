"use client";

import { useEffect, useState } from "react";

type Banner = { key: "story" | "feed"; label: string; src: string };

const pill =
  "inline-flex items-center justify-center rounded-full border-4 border-paper px-4 py-2 text-sm font-extrabold uppercase tracking-wide text-paper hover:bg-paper hover:text-nobe disabled:opacity-60";

/**
 * Share ke semua platform. Link-nya otomatis bawa preview banner (og:image).
 * Buat Story/Feed Instagram, TikTok, dan Status WA, link gak bisa jadi gambar,
 * jadi yang dikirim file bannernya lewat menu share HP.
 */
export default function ShareButtons({
  url,
  text,
  banners,
  name,
  open: startOpen = false,
}: {
  url: string;
  text: string;
  banners: { story: string; feed: string };
  name: string;
  /** Gambar Story & Feed langsung kebuka (kartu pemain: gambarnya yang utama). */
  open?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(startOpen);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Salin link ini:", url);
    }
  }

  async function nativeShare() {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: document.title, text, url });
    } catch {
      /* dibatalin user */
    }
  }

  const list: Banner[] = [
    { key: "story", label: "Story / Status", src: banners.story },
    { key: "feed", label: "Feed", src: banners.feed },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-[#25d366] px-5 py-3 font-extrabold uppercase tracking-wide text-ink block-shadow-sm transition-transform hover:-translate-y-0.5"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="currentColor">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z" />
          </svg>
          Share ke WhatsApp
        </a>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="rounded-full border border-ink/15 bg-ball px-5 py-3 font-extrabold uppercase tracking-wide text-ink block-shadow-sm transition-transform hover:-translate-y-0.5"
        >
          Banner Story & Feed
        </button>
      </div>
      {open ? (
        <div className="grid max-w-md grid-cols-2 gap-3 rounded-2xl border border-ink/15 bg-paper p-3 text-ink">
          {list.map((b) => <BannerItem key={b.key} banner={b} fileName={`nobe-${name}-${b.key}.jpg`} />)}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={pill}>{copied ? "Link disalin ✓" : "Salin link"}</button>
        <a className={pill} target="_blank" rel="noopener noreferrer" href={`https://t.me/share/url?url=${u}&text=${t}`}>Telegram</a>
        <a className={pill} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`}>Facebook</a>
        <a className={pill} target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?url=${u}&text=${t}`}>X</a>
        <button type="button" onClick={nativeShare} className={`${pill} sm:hidden`}>Lainnya</button>
      </div>
    </div>
  );
}

/**
 * File banner diambil begitu panel dibuka, bukan pas tombol dipencet: Safari
 * cuma ngizinin menu share kalau dipanggil langsung dari tap.
 */
function BannerItem({ banner, fileName }: { banner: Banner; fileName: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    let live = true;
    let obj = "";
    fetch(banner.src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        if (!live) return;
        obj = URL.createObjectURL(blob);
        setPreview(obj);
        setFile(new File([blob], fileName, { type: "image/jpeg" }));
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (obj) URL.revokeObjectURL(obj);
    };
  }, [banner.src, fileName]);

  const canShare = !!file && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });
  const btn = "block w-full rounded-full border border-ink/20 px-2 py-1.5 text-center text-xs font-extrabold uppercase";

  return (
    <div className="space-y-2">
      <p className="text-xs font-extrabold uppercase">{banner.label}</p>
      <div className="relative grid h-52 place-items-center overflow-hidden rounded-xl border border-ink/20 bg-cream">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`Banner ${banner.label}`} className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <span className="px-2 text-center text-xs font-bold text-muted">{failed ? "Gagal kebuka, coba lagi nanti" : "Nyiapin banner…"}</span>
        )}
      </div>
      {file && canShare ? (
        <button type="button" className={`${btn} bg-ball`} onClick={() => void navigator.share({ files: [file] }).catch(() => {})}>Share gambar</button>
      ) : null}
      {preview ? <a href={preview} download={fileName} className={btn}>Simpan</a> : null}
    </div>
  );
}
