"use client";

import { useEffect, useState } from "react";
import { Btn } from "./ui";

const KEY = "nobe-install-hint";
type InstallEvent = Event & { prompt: () => Promise<void> };

/** Cara masang panel admin jadi aplikasi. Hilang kalau udah dipasang atau ditutup. */
export default function InstallHint() {
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const installed = nav.standalone || window.matchMedia("(display-mode: standalone)").matches;
    setIos(/iPhone|iPad|iPod/.test(nav.userAgent));
    try {
      setShow(!installed && !localStorage.getItem(KEY));
    } catch {
      setShow(!installed);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!show) return null;

  function hide() {
    setShow(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* gak apa-apa */
    }
  }

  return (
    <aside className="mb-6 flex items-center gap-4 rounded-2xl border border-ink/15 bg-cream p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/admin-192.png" alt="" width={56} height={56} className="shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="font-extrabold uppercase">Pasang jadi aplikasi</p>
        <p className="text-sm text-muted">
          {ios
            ? "Di Safari, pencet tombol Share, terus pilih “Tambah ke Layar Utama”."
            : "Buka menu browser, terus pilih “Instal aplikasi” atau “Tambahkan ke layar utama”."}
        </p>
        {prompt ? <Btn type="button" className="mt-2" onClick={() => void prompt.prompt()}>Pasang</Btn> : null}
      </div>
      <button type="button" onClick={hide} aria-label="Tutup petunjuk" className="self-start text-2xl font-bold leading-none">×</button>
    </aside>
  );
}
