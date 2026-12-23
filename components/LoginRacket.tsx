"use client";

import type { User } from "firebase/auth";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Sticker from "@/components/Sticker";
import { countdownLabel, dateParts, eventState, todayJakarta } from "@/lib/format";

type Fb = typeof import("@/lib/firebase");
/**
 * Kapan stiker nyapa sendiri:
 *  - belum masuk: tiap situs/aplikasinya dibuka lagi (sekali per sesi)
 *  - udah masuk : sekali sehari per event, itu pun kalau belum daftar
 */
const once = (store: () => Storage, key: string, val: string) => {
  try {
    if (store().getItem(key) === val) return false;
    store().setItem(key, val);
    return true;
  } catch {
    return false; // penyimpanan diblokir: mending gak muncul daripada muncul terus
  }
};
type NextEvent = { slug: string; title: string; date: string; time: string; location: string; status: string };

/**
 * Tombol raket yang ngambang di semua halaman: tap = pop-up login Google,
 * habis itu langsung diajak ke event terdekat.
 *
 * Firebase dimuat belakangan supaya halaman tetap ringan. Tapi harus udah siap
 * SEBELUM tombol Google dipencet: Safari ngeblokir popup kalau ada jeda.
 */
export default function LoginRacket() {
  const path = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [fb, setFb] = useState<Fb | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [next, setNext] = useState<NextEvent | null>(null);
  const [staff, setStaff] = useState(false);
  const [invite, setInvite] = useState(false); // stiker ajakan buat yang udah masuk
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

  // Halaman satu event dilewat, di sana udah ada form daftarnya.
  const greets = path === "/" || path === "/events" || path.startsWith("/articles");
  useEffect(() => {
    if (!greets || !fb || !ready) return;
    let gone = false;
    const t = window.setTimeout(async () => {
      const ev = await loadNext();
      if (gone || document.hidden || document.querySelector("dialog[open]")) return;
      if (!user) {
        if (once(() => sessionStorage, "nobe-stiker", "1")) show(false);
        return;
      }
      if (!ev || ev.status !== "open" || !fb.db) return;
      const f = await import("firebase/firestore");
      const mine = await f.getDoc(f.doc(fb.db, "events", ev.slug, "participants", user.uid)).catch(() => null);
      if (gone || !mine || mine.exists() || document.querySelector("dialog[open]")) return;
      if (once(() => localStorage, "nobe-ajak", `${ev.slug} ${todayJakarta()}`)) show(true);
    }, 1800);
    return () => {
      gone = true;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [greets, fb, ready, user]);

  // Tombol raket minggir kalau bakal nutupin tombol penting ([data-cta]).
  const [dodge, setDodge] = useState(false);
  useEffect(() => {
    if (hidden) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const top = window.innerHeight - 76;
      const left = window.innerWidth - 150;
      setDodge([...document.querySelectorAll("[data-cta]")].some((e) => {
        const r = e.getBoundingClientRect();
        return r.bottom > top && r.top < window.innerHeight && r.right > left;
      }));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(check);
    };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [hidden, path, ready]);

  if (hidden || !fb) return null;

  function show(asInvite: boolean) {
    setMsg(null);
    setInvite(asInvite);
    dialog.current?.showModal();
  }

  async function loadNext(): Promise<NextEvent | null> {
    if (!fb?.db) return null;
    try {
      const f = await import("firebase/firestore");
      const snap = await f.getDocs(
        f.query(f.collection(fb.db, "events"), f.where("date", ">=", todayJakarta()), f.orderBy("date"), f.limit(5)),
      );
      const ev = snap.docs.map((d) => ({ ...(d.data() as NextEvent), slug: d.id })).find((e) => eventState(e.date, e.time) !== "done") ?? null;
      setNext(ev);
      return ev;
    } catch (e) {
      console.error("[login] event terdekat:", e);
      return null;
    }
  }

  function open() {
    show(false);
    void loadNext();
  }

  async function login() {
    setMsg(null);
    try {
      await fb!.loginWithGoogle();
    } catch (e) {
      setMsg(fb!.authErrorMessage(e));
    }
  }

  function joinNext() {
    close();
    if (next) router.push(`/events/${next.slug}#ikut`);
  }

  const close = () => dialog.current?.close();
  const d = next ? dateParts(next.date) : null;
  const when = next ? [countdownLabel(next.date, next.time, todayJakarta()), next.time, next.location].filter(Boolean).join(", ") : "";
  const first = user?.displayName?.split(" ")[0];

  return (
    <>
      <button
        type="button"
        onClick={open}
        data-dodge={dodge || undefined}
        aria-label={user ? "Akun kamu" : "Masuk dan ikut main"}
        className={`login-racket fixed right-4 z-40 flex items-center gap-1.5 rounded-full border-2 border-ink bg-ball py-1 text-xs font-extrabold text-ink transition-transform hover:-translate-y-1 sm:text-sm ${user ? "px-1.5" : "pl-1.5 pr-3 sm:pr-4"}`}
      >
        <Racket className="h-8 w-8 sm:h-10 sm:w-10" />
        {!ready ? "Ikut main" : user ? <span className="sr-only">Hai, {(first ?? "kamu").slice(0, 12)}</span> : "Masuk"}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="login-title"
        onClick={(e) => e.target === e.currentTarget && close()}
        className={`login-pop m-auto p-0 text-ink ${user && !invite ? "w-[min(24rem,calc(100vw-2rem))] rounded-3xl bg-paper" : "w-[min(23rem,calc(100vw-1.5rem))] overflow-visible bg-transparent"}`}
      >
        {user && !invite ? (
          <div className="relative p-6 text-center">
            <button type="button" onClick={close} aria-label="Tutup" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-2xl font-bold">×</button>
            <h2 id="login-title" className="mt-4 font-display text-3xl leading-none">Hai, {first ?? "kamu"}!</h2>
            <p className="mt-2 text-sm text-muted">{user.email}</p>
            {next && d ? (
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-cream p-3 text-left">
                <div className="shrink-0 rounded-xl bg-ball px-3 py-2 text-center leading-none">
                  <span className="block font-varsity text-2xl">{d.day}</span>
                  <span className="text-[0.65rem] font-extrabold">{d.month}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-nobe-deep">{when}</p>
                  <p className="line-clamp-2 break-words font-bold leading-tight">{next.title}</p>
                </div>
              </div>
            ) : null}
            <Link href={next ? `/events/${next.slug}#ikut` : "/events"} onClick={close} className="mt-5 block rounded-full bg-nobe px-5 py-3 font-bold text-paper">
              {next ? "Ikut event ini" : "Lihat semua event"}
            </Link>
            {staff ? <Link href="/admin" onClick={close} className="mt-3 block rounded-full bg-ball px-5 py-3 font-bold">Panel admin</Link> : null}
            <button type="button" onClick={() => void fb.logout()} className="mt-4 p-2 text-sm font-bold text-muted underline">Keluar</button>
          </div>
        ) : (
          <div className="relative">
            <h2 id="login-title" className="sr-only">{user ? "Yuk main!" : "Yuk main! Masuk dulu"}</h2>
            <button type="button" onClick={close} aria-label="Tutup" className="absolute -top-2 right-2 z-20 grid h-11 w-11 place-items-center rounded-full bg-paper text-2xl font-bold">×</button>
            {/* Seluruh stiker = satu tombol: ke Google, atau ke event kalau udah masuk. */}
            <button type="button" onClick={user ? joinNext : login} aria-label={user ? "Ikut event ini" : "Masuk pakai Google"} className="sticker block w-full text-center">
              <span className="mx-auto -mb-10 block w-[62%] -rotate-3 rounded-3xl border-8 border-paper bg-nobe px-3 pb-12 pt-3 text-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/nobe-cat.svg" alt="" className="mx-auto h-32 w-auto" />
              </span>
              <Sticker className="relative block w-full" />
              {next ? (
                <span className="relative -mt-14 mx-auto block w-fit max-w-[84%] rotate-2 rounded-2xl bg-ball px-4 py-2 leading-tight">
                  <span className="block text-xs font-bold">{when}</span>
                  <span className="line-clamp-1 text-sm font-extrabold">{next.title}</span>
                </span>
              ) : null}
              <span className={`sticker-tap relative mx-auto flex w-fit items-center gap-2.5 rounded-full bg-paper px-6 py-3 font-extrabold ring-4 ring-ball ${next ? "mt-4" : "-mt-8"}`}>
                {user ? "Ikut event ini" : <><GoogleIcon /> Masuk pakai Google</>}
              </span>
            </button>
          </div>
        )}
        {msg ? <p role="status" className="mx-auto mt-3 w-fit rounded-full bg-paper px-4 py-2 text-center text-sm font-bold text-red-700">{msg}</p> : null}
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
