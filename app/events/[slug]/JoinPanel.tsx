"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import ScrollBox from "@/components/ScrollBox";
import {
  auth,
  authErrorMessage,
  db,
  firebaseEnabled,
  loginWithGoogle,
  logout,
} from "@/lib/firebase";
import type { Participant } from "@/lib/types";

/**
 * Daftar peserta pakai akun Google.
 *
 * Nama dan foto diambil dari akun Google, gak bisa diketik sendiri. Aturan
 * yang sama dijaga firestore.rules, jadi gak bisa diakalin dari luar situs.
 *
 * Dua dokumen ditulis sekaligus (batch):
 *  - participants/{uid}: nama + foto, kebaca publik buat daftar di halaman
 *  - contacts/{uid}: email + nomor WA, cuma admin yang bisa baca
 * Dipisah supaya email dan nomor peserta gak ikut kebuka ke semua orang.
 */
export default function JoinPanel({
  slug,
  quota,
  closed,
  past,
}: {
  slug: string;
  quota: number;
  closed: boolean;
  past: boolean;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseEnabled);
  const [people, setPeople] = useState<Participant[]>([]);
  const [loaded, setLoaded] = useState(!firebaseEnabled);
  const [wa, setWa] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, "events", slug, "participants"), orderBy("joinedAt", "asc"));
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        setPeople(
          // Yang belum kesimpan di server jangan dibilang "terdaftar" dulu.
          snap.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => {
            const v = d.data();
            return {
              uid: d.id,
              name: String(v.name ?? ""),
              photoURL: String(v.photoURL ?? ""),
              joinedAt: v.joinedAt?.toDate?.() ?? null,
            };
          }),
        );
        setLoaded(true);
      },
      (e) => {
        console.error("[participants]", e);
        setLoaded(true);
      },
    );
  }, [slug]);

  const joined = useMemo(() => !!user && people.some((p) => p.uid === user.uid), [user, people]);
  const full = quota > 0 && people.length >= quota;

  async function login() {
    setMsg(null);
    try {
      await loginWithGoogle();
    } catch (e) {
      setMsg(authErrorMessage(e));
    }
  }

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !user) return;
    const cleanWa = wa.replace(/[^\d+]/g, "").slice(0, 20);
    setBusy(true);
    setMsg(null);
    try {
      // Pakai isi token (bukan user.displayName) karena itu yang dicocokin rules.
      const { claims } = await user.getIdTokenResult(true);
      const name = typeof claims.name === "string" ? claims.name : "";
      if (!name) {
        setMsg("Akun Google kamu belum ada namanya. Isi dulu di akun Google, terus login lagi.");
        return;
      }
      const batch = writeBatch(db);
      batch.set(doc(db, "events", slug, "participants", user.uid), {
        name,
        photoURL: typeof claims.picture === "string" ? claims.picture : "",
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, "events", slug, "contacts", user.uid), {
        name,
        email: user.email ?? "",
        wa: cleanWa,
        joinedAt: serverTimestamp(),
      });
      await batch.commit();
      setMsg("Kamu udah terdaftar. Sampai ketemu di lapangan! 🎾");
    } catch (err) {
      console.error(err);
      setMsg("Pendaftaran gagal. Mungkin pendaftarannya baru aja ditutup — refresh dan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    if (!db || !user) return;
    if (!window.confirm("Batal ikut event ini?")) return;
    setBusy(true);
    setMsg(null);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, "events", slug, "participants", user.uid));
      batch.delete(doc(db, "events", slug, "contacts", user.uid));
      await batch.commit();
      setMsg("Oke, kamu udah dikeluarin dari daftar.");
    } catch (err) {
      console.error(err);
      setMsg("Gagal batal. Coba lagi sebentar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside id="ikut" data-cta className="scroll-mt-24 rounded-3xl border border-ink/15 bg-cream p-5 block-shadow sm:p-6" aria-labelledby="join-title">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-nobe">Pendaftaran</p>
          <h2 id="join-title" className="font-display text-3xl uppercase leading-none">Ikut main</h2>
        </div>
        <p className="text-right font-varsity text-3xl leading-none">
          {people.length}
          {quota > 0 ? <span className="text-lg text-muted">/{quota}</span> : null}
          <span className="block text-[0.6rem] font-sans font-extrabold uppercase tracking-widest text-muted">peserta</span>
        </p>
      </div>

      <div className="mt-5">
        {!firebaseEnabled ? (
          <Note>Pendaftaran online segera dibuka.</Note>
        ) : past ? (
          <Note>Event ini udah lewat. Cek event berikutnya ya.</Note>
        ) : !authReady ? (
          <Note>Sebentar…</Note>
        ) : joined ? (
          <div className="space-y-3">
            <Note tone="ok">Kamu udah terdaftar sebagai peserta. ✓</Note>
            <button type="button" onClick={leave} disabled={busy} className="text-sm font-bold text-muted underline disabled:opacity-50">
              Batal ikut
            </button>
          </div>
        ) : closed ? (
          <Note>Pendaftaran event ini udah ditutup.</Note>
        ) : full ? (
          <Note>Kuota udah penuh. Pantau terus, siapa tau ada yang batal.</Note>
        ) : !user ? (
          <button
            type="button"
            onClick={login}
            className="flex w-full items-center justify-center gap-3 rounded-full border border-ink/15 bg-paper px-5 py-3 font-extrabold uppercase tracking-wide block-shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <GoogleIcon /> Daftar pakai Google
          </button>
        ) : (
          <form onSubmit={join} className="space-y-3">
            <div className="flex items-center gap-3 rounded-2xl border border-ink/20 bg-paper p-3">
              {user.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded-full border border-ink/20 object-cover" />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{user.displayName}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
              <GoogleIcon />
            </div>
            <label className="block">
              <span className="text-sm font-bold">No. WhatsApp <span className="font-normal text-muted">(opsional, cuma admin yang lihat)</span></span>
              <input
                value={wa}
                onChange={(e) => setWa(e.target.value)}
                inputMode="tel"
                maxLength={20}
                placeholder="08xxxxxxxxxx"
                className="mt-1 w-full rounded-xl border border-ink/20 bg-paper px-3 py-2 font-semibold"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full border border-ink/15 bg-nobe px-5 py-3 font-extrabold uppercase tracking-wide text-paper block-shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              {busy ? "Mendaftar…" : "Gabung event ini"}
            </button>
            <p className="text-xs text-muted">
              Nama dan foto ngikutin akun Google kamu, gak bisa diubah di sini.{" "}
              <button type="button" onClick={logout} className="underline">Ganti akun</button>
            </p>
          </form>
        )}
        {msg ? <p className="mt-3 text-sm font-bold text-nobe-deep" role="status">{msg}</p> : null}
      </div>

      <h3 className="mt-6 mb-3 font-display text-xl uppercase">Yang udah daftar</h3>
      <ScrollBox label="Daftar peserta" height="h-80">
        {!loaded ? (
          <p className="p-2 text-sm text-muted">Memuat…</p>
        ) : people.length ? (
          <ol className="divide-y-2 divide-ink/10">
            {people.map((p, i) => (
              <li key={p.uid} className="flex items-center gap-3 py-2">
                <span className="w-7 text-right font-varsity text-lg text-muted">{i + 1}</span>
                {p.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photoURL} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full border border-ink/20 object-cover" />
                ) : (
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-ink/20 bg-nobe text-xs font-bold text-paper">
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="truncate font-semibold">{p.name}</span>
                {user?.uid === p.uid ? <span className="ml-auto rounded-full bg-ball px-2 text-[0.65rem] font-extrabold uppercase">Kamu</span> : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="p-2 text-sm text-muted">Belum ada yang daftar. Jadi yang pertama!</p>
        )}
      </ScrollBox>
    </aside>
  );
}

function Note({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "ok" }) {
  return (
    <p className={`rounded-2xl border border-ink/20 px-4 py-3 font-bold ${tone === "ok" ? "bg-nobe text-paper" : "bg-paper"}`}>
      {children}
    </p>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8a6 6 0 0 1 0-12c1.9 0 3.1.8 3.8 1.5l2.6-2.5A9.6 9.6 0 0 0 12 2.4a9.6 9.6 0 1 0 0 19.2c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z" />
    </svg>
  );
}
