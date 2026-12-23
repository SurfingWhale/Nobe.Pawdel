"use client";

import { useLayoutEffect, useState } from "react";
import Wordmark from "./Wordmark";

const KEY = "nobe-intro";

/**
 * Intro kucing ngayun raket (±2 detik) waktu halaman event pertama kali dibuka.
 * Nutupnya pakai CSS, jadi halaman tetap kebuka walau JavaScript telat.
 * Cuma muncul sekali per sesi, dan gak muncul kalau HP di-set "kurangi gerakan".
 */
export default function CatIntro() {
  const [show, setShow] = useState(true);

  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem(KEY)) setShow(false);
    } catch {
      /* mode privat tertentu: biarin intronya jalan */
    }
  }, []);

  if (!show) return null;
  return (
    <div
      aria-hidden
      className="cat-intro"
      onAnimationEnd={() => {
        try {
          sessionStorage.setItem(KEY, "1");
        } catch {
          /* gak apa-apa */
        }
        setShow(false);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/nobe-cat.svg" alt="" width={488} height={383} className="h-auto w-72 max-w-[75vw]" />
      <Wordmark className="h-auto w-72 max-w-[75vw] text-paper" />
    </div>
  );
}
