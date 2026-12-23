"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { collection, doc, getDocFromServer, getDocsFromServer, limit, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import { BallLoader } from "@/components/PageLoader";
import { auth, authErrorMessage, db, firebaseEnabled, loginWithGoogle, logout } from "@/lib/firebase";
import ArticlesAdmin from "./ArticlesAdmin";
import EventsAdmin from "./EventsAdmin";
import HomeAdmin from "./HomeAdmin";
import InstallHint from "./InstallHint";
import PhotosAdmin from "./PhotosAdmin";
import ResultsAdmin from "./ResultsAdmin";
import TeamAdmin from "./TeamAdmin";
import { Btn } from "./ui";

type Tab = "events" | "results" | "photos" | "articles" | "home" | "team";
type Role = "owner" | "admin" | "editor";
const TAB_LABEL: Record<Tab, string> = { events: "Event", results: "Hasil", photos: "Foto", articles: "Cerita", home: "Beranda", team: "Tim" };
const TAB_NOTE: Record<Tab, string> = {
  events: "Banner jadwal yang bakal main. Orang daftar dari sini.",
  results: "Isi skor dan juara habis main. Langsung tayang di beranda.",
  photos: "Drop foto aja, langsung masuk galeri beranda. Gak jadi artikel.",
  articles: "Recap habis main: cerita, klasemen, dan fotonya.",
  home: "Urutan dan isi halaman depan.",
  team: "Siapa aja yang boleh masuk panel ini.",
};
const ROLE_LABEL: Record<Role, string> = { owner: "Owner", admin: "Admin", editor: "Penulis" };

/** Dipanggil setelah adminCheck lolos, jadi minimal dia penulis. */
async function findRole(u: User): Promise<Role> {
  const isOwner = await getDocsFromServer(query(collection(db!, "ownerCheck"), limit(1))).then(() => true, () => false);
  if (isOwner) return "owner";
  const mine = await getDocFromServer(doc(db!, "admins", u.email ?? "-")).catch(() => null);
  return mine?.data()?.role === "editor" ? "editor" : "admin";
}

type Gate = "loading" | "out" | "checking" | "denied" | "error" | "admin";

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [gate, setGate] = useState<Gate>(firebaseEnabled ? "loading" : "out");
  const [tab, setTab] = useState<Tab>("events");
  const [role, setRole] = useState<Role>("editor");
  const [err, setErr] = useState<string | null>(null);
  // Naik tiap "bikin baru" dipencet; form-nya ngosongin diri dan scroll ke atas.
  const [create, setCreate] = useState(0);

  // Foto dari tombol "+ Foto", nunggu diambil tab Foto.
  const [dropped, setDropped] = useState<File[]>([]);

  function startCreate(t: "events" | "articles") {
    setTab(t);
    setCreate((n) => n + 1);
  }

  // Shortcut dari ikon aplikasi: /admin?buat=event, ?buat=foto, atau ?buat=artikel
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("buat");
    if (want === "foto") setTab("photos");
    else if (want === "event" || want === "artikel") startCreate(want === "event" ? "events" : "articles");
    else return;
    window.history.replaceState(null, "", "/admin");
  }, []);

  useEffect(() => {
    if (!auth || !db) return;
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) return setGate("out");
      setGate("checking");
      try {
        // Koleksi adminCheck kosong; rules cuma ngizinin admin bacanya.
        await getDocsFromServer(query(collection(db!, "adminCheck"), limit(1)));
        const r = await findRole(u);
        setRole(r);
        if (r === "editor") setTab((t) => (t === "articles" ? t : "photos"));
        setGate("admin");
      } catch (e) {
        const code = (e as { code?: string })?.code ?? "";
        console.error("[admin] cek akses:", e);
        setErr(code || "unknown");
        setGate(code === "permission-denied" ? "denied" : "error");
      }
    });
  }, []);

  if (!firebaseEnabled) {
    return (
      <Shell>
        <h1 className="font-display text-4xl uppercase">Admin belum nyala</h1>
        <p className="mt-3 max-w-lg text-muted">
          Environment variable Firebase belum dipasang di Vercel. Langkahnya ada di README repo
          (bagian “Setup sekali”).
        </p>
      </Shell>
    );
  }

  if (gate === "loading" || gate === "checking") {
    return <Shell><BallLoader label="Ngecek akses…" /></Shell>;
  }

  if (gate === "out") {
    return (
      <Shell>
        <p className="eyebrow text-nobe">Panel club</p>
        <h1 className="mt-2 font-display text-5xl uppercase">Admin</h1>
        <p className="mt-3 text-muted">Masuk pakai akun Google admin buat upload flyer, foto, dan cerita.</p>
        <Btn
          className="mt-6"
          onClick={async () => {
            setErr(null);
            try {
              await loginWithGoogle();
            } catch (e) {
              setErr(authErrorMessage(e));
            }
          }}
        >
          Masuk pakai Google
        </Btn>
        {err ? <p className="mt-3 font-bold text-red-700">{err}</p> : null}
      </Shell>
    );
  }

  if (gate === "error") {
    return (
      <Shell>
        <h1 className="font-display text-4xl uppercase">Database belum kebaca</h1>
        <p className="mt-3 text-muted">
          Ini bukan soal akun kamu. Kemungkinan database Firestore belum dibuat, atau koneksinya lagi putus.
          Cek bagian “Setup sekali” di README, terus coba lagi.
        </p>
        <p className="mt-2 text-sm text-muted">Kode: {err}</p>
        <Btn className="mt-6" onClick={() => window.location.reload()}>Coba lagi</Btn>
      </Shell>
    );
  }

  if (gate === "denied") {
    return (
      <Shell>
        <h1 className="font-display text-4xl uppercase">Belum punya akses</h1>
        <p className="mt-3 text-muted">
          {user?.email} belum punya akses. Minta owner club buat nambahin email ini di menu Tim.
        </p>
        <Btn tone="ghost" className="mt-6" onClick={logout}>Ganti akun</Btn>
      </Shell>
    );
  }

  const tabs: Tab[] = role === "owner" ? ["events", "results", "photos", "articles", "home", "team"] : role === "admin" ? ["events", "results", "photos", "articles", "home"] : ["photos", "articles"];

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 sm:mb-6">
        <div>
          <p className="eyebrow text-nobe">{ROLE_LABEL[role]}</p>
          <h1 className="font-display text-3xl uppercase leading-none sm:text-4xl">Admin</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:inline">{user?.email}</span>
          <Btn tone="ghost" onClick={logout}>Keluar</Btn>
        </div>
      </div>
      <InstallHint />
      <div className="mb-4 flex gap-2 sm:mb-6 sm:gap-3">
        {role !== "editor" ? <button type="button" onClick={() => startCreate("events")} className="min-h-11 flex-1 rounded-full border border-ink/20 bg-ball px-3 text-sm font-extrabold sm:px-5">
          + Event
        </button> : null}
        <label className="grid min-h-11 flex-1 cursor-pointer place-items-center rounded-full border border-ink/20 bg-paper px-3 text-sm font-extrabold focus-within:ring-4 focus-within:ring-nobe sm:px-5">
          + Foto
          <input
            type="file" accept="image/*" multiple className="sr-only"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              if (!files.length) return;
              setDropped(files);
              setTab("photos");
            }}
          />
        </label>
        <button type="button" onClick={() => startCreate("articles")} className="min-h-11 flex-1 rounded-full border border-ink/20 bg-nobe px-3 text-sm font-extrabold text-paper sm:px-5">
          + Cerita
        </button>
      </div>
      <div role="tablist" className="mb-2 flex rounded-full border border-ink/20 bg-paper p-1 sm:inline-flex">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t);
              setCreate(0);
            }}
            className={`rounded-full min-h-10 flex-auto px-1 text-[0.7rem] font-extrabold sm:flex-none sm:px-5 sm:text-sm ${tab === t ? "bg-nobe text-paper" : ""}`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      <p className="mb-4 text-sm text-muted sm:mb-6">{TAB_NOTE[tab]}</p>
      {tab === "photos" ? (
        <PhotosAdmin dropped={dropped} onTaken={() => setDropped([])} />
      ) : tab === "team" && role === "owner" ? (
        <TeamAdmin owner={user?.email ?? ""} />
      ) : tab === "home" && role !== "editor" ? (
        <HomeAdmin />
      ) : tab === "results" && role !== "editor" ? (
        <ResultsAdmin />
      ) : tab === "events" && role !== "editor" ? (
        <EventsAdmin create={create} />
      ) : (
        <ArticlesAdmin create={create} />
      )}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">{children}</div>;
}
