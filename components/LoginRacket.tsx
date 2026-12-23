"use client";

import type { User } from "firebase/auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { countdownLabel, dateParts, todayJakarta } from "@/lib/format";

type Fb = typeof import("@/lib/firebase");
type NextEvent = { slug: string; title: string; date: string; time: string; location: string };

/**
 * Tombol raket yang ngambang di semua halaman: tap = pop-up login Google,
 * habis itu langsung diajak ke event terdekat.
 *
 * Firebase dimuat belakangan supaya halaman tetap ringan. Tapi harus udah siap
 * SEBELUM tombol Google dipencet: Safari ngeblokir popup kalau ada jeda.
 */
export default function LoginRacket() {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [fb, setFb] = useState<Fb | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [next, setNext] = useState<NextEvent | null>(null);
  const [staff, setStaff] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const hidden = path.startsWith("/admin");

  useEffect(() => {
    if (hidden) return;
    let stop: (() => void) | undefined;
    let gone = false;
    void Promise.all([import("@/lib/firebase"), import("firebase/auth")]).then(([m, a]) => {
      if (gone || !m.auth) return;
      setFb(m);
      stop = a.onAuthStateChanged(m.auth, (u) => {
        setUser(u);
        setReady(true);
      });
    }).catch((e) => console.error("[login]", e));
    return () => {
      gone = true;
      stop?.();
    };
  }, [hidden]);

  // Tim club dikasih jalan pintas ke panel. Bukan pengaman: itu tugas rules.
  useEffect(() => {
    setStaff(false);
    if (!user || !fb?.db) return;
    const store = fb.db;
    let gone = false;
    void import("firebase/firestore")
      .then((f) => f.getDocs(f.query(f.collection(store, "adminCheck"), f.limit(1))))
      .then(() => !gone && setStaff(true), () => {});
    return () => {
      gone = true;
    };
  }, [user, fb]);

  // Pindah halaman = pop-up ketutup.
  useEffect(() => dialog.current?.close(), [path]);

  if (hidden || !fb) return null;

  async function open() {
    setMsg(null);
    dialog.current?.showModal();
    if (!fb?.db) return;
    try {
      const f = await import("firebase/firestore");
      const snap = await f.getDocs(
        f.query(f.collection(fb.db, "events"), f.where("date", ">=", todayJakarta()), f.orderBy("date"), f.limit(1)),
      );
      setNext(snap.empty ? null : { ...(snap.docs[0].data() as NextEvent), slug: snap.docs[0].id });
    } catch (e) {
      console.error("[login] event terdekat:", e);
    }
  }

  async function login() {
    setMsg(null);
    try {
      await fb!.loginWithGoogle();
    } catch (e) {
      setMsg(fb!.authErrorMessage(e));
    }
  }

  const close = () => dialog.current?.close();
  const d = next ? dateParts(next.date) : null;
  const first = user?.displayName?.split(" ")[0];

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={user ? "Akun kamu" : "Masuk dan ikut main"}
        className="login-racket fixed right-4 z-40 flex items-center gap-1.5 rounded-full border border-ink/15 bg-ball py-1 pl-1.5 pr-3 text-xs font-extrabold text-ink block-shadow-sm sm:pr-4 sm:text-sm transition-transform hover:-translate-y-1"
      >
        <Racket className="h-8 w-8 sm:h-10 sm:w-10" />
        {!ready ? "Ikut main" : user ? `Hai, ${(first ?? "kamu").slice(0, 12)}` : "Masuk"}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="login-title"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="login-pop m-auto w-[min(24rem,calc(100vw-2rem))] rounded-3xl border border-ink/15 bg-paper p-0 text-ink"
      >
        <div className="relative p-6 text-center">
          <button type="button" onClick={close} aria-label="Tutup" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-2xl font-bold">×</button>
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-ink/15 bg-ball">
            <Racket className="login-swing h-16 w-16" />
          </div>
          <h2 id="login-title" className="mt-4 font-display text-3xl uppercase leading-none">
            {user ? `Hai, ${first ?? "kamu"}!` : "Yuk, ikut main"}
          </h2>
          <p className="mt-2 text-sm font-semibold text-muted">
            {user ? user.email : "Masuk dulu pakai Google, terus tinggal pilih event. Nama dan foto kamu otomatis keisi."}
          </p>

          {next && d ? (
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-ink/20 bg-cream p-3 text-left">
              <div className="shrink-0 rounded-xl border border-ink/20 bg-ball px-3 py-2 text-center leading-none">
                <span className="block font-varsity text-2xl">{d.day}</span>
                <span className="text-[0.65rem] font-extrabold">{d.month}</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-nobe-deep">{countdownLabel(next.date, next.time, todayJakarta())}{next.time ? `, ${next.time}` : ""}</p>
                <p className="line-clamp-2 break-words font-extrabold leading-tight">{next.title}</p>
              </div>
            </div>
          ) : null}

          {user ? (
            <>
              <Link
                href={next ? `/events/${next.slug}#ikut` : "/events"}
                onClick={close}
                className="mt-5 block rounded-full border border-ink/15 bg-nobe px-5 py-3 font-extrabold uppercase text-paper block-shadow-sm"
              >
                {next ? "Ikut event ini →" : "Lihat semua event →"}
              </Link>
              {staff ? (
                <Link href="/admin" onClick={close} className="mt-3 block rounded-full border border-ink/15 bg-ball px-5 py-3 font-extrabold uppercase">Panel admin</Link>
              ) : null}
              <button type="button" onClick={() => void fb.logout()} className="mt-4 p-2 text-sm font-bold text-muted underline">Keluar</button>
            </>
          ) : (
            <button
              type="button"
              onClick={login}
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-full border border-ink/15 bg-paper px-5 py-3 font-extrabold uppercase block-shadow-sm"
            >
              <GoogleIcon /> Masuk pakai Google
            </button>
          )}
          {msg ? <p role="status" className="mt-3 text-sm font-bold text-red-700">{msg}</p> : null}
        </div>
      </dialog>
    </>
  );
}

function Racket({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <g transform="rotate(38 32 32)" stroke="#141414" strokeWidth="3" strokeLinejoin="round">
        <path d="M28.5 40h7l-.5 19a3 3 0 0 1-6 0Z" fill="#141414" />
        <path d="M32 4c9.5 0 15 7 15 16 0 9-6 14-10 21H27c-4-7-10-12-10-21C17 11 22.5 4 32 4Z" fill="#109b58" />
        <g fill="#fbfaf5" stroke="none">
          {[[26, 13], [32, 12], [38, 13], [24, 20], [32, 19], [40, 20], [27, 27], [32, 26], [37, 27]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />
          ))}
        </g>
      </g>
      <circle cx="54" cy="51" r="6" fill="#fbfaf5" stroke="#141414" strokeWidth="3" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.900h5.400c-.2 1.3-1.6 3.8-5.4 3.800a6 6 0 0 1 0-12c1.9 0 3.1.8 3.8 1.500l2.6-2.500A9.6 9.6 0 0 0 12 2.400a9.6 9.6 0 1 0 0 19.200c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.600H12Z" />
    </svg>
  );
}
