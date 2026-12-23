"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { collection, doc, getDocFromServer, getDocsFromServer, limit, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import { auth, authErrorMessage, db, firebaseEnabled, loginWithGoogle, logout } from "@/lib/firebase";
import ArticlesAdmin from "./ArticlesAdmin";
import EventsAdmin from "./EventsAdmin";
import InstallHint from "./InstallHint";
import TeamAdmin from "./TeamAdmin";
import { Btn } from "./ui";

type Tab = "events" | "articles" | "team";
type Role = "owner" | "admin" | "editor";
const TAB_LABEL: Record<Tab, string> = { events: "Event & flyer", articles: "Artikel", team: "Tim" };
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

  function startCreate(t: "events" | "articles") {
    setTab(t);
    setCreate((n) => n + 1);
  }

  // Shortcut dari ikon aplikasi: /admin?buat=event atau ?buat=artikel
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("buat");
    if (want !== "event" && want !== "artikel") return;
    startCreate(want === "event" ? "events" : "articles");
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
        if (r === "editor") setTab("articles");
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
    return <Shell><p className="font-bold">Ngecek akses…</p></Shell>;
  }

  if (gate === "out") {
    return (
      <Shell>
        <p className="eyebrow text-nobe">Panel club</p>
        <h1 className="mt-2 font-display text-5xl uppercase">Admin</h1>
        <p className="mt-3 text-muted">Masuk pakai akun Google admin buat upload flyer dan nulis artikel.</p>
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

  const tabs: Tab[] = role === "owner" ? ["events", "articles", "team"] : role === "admin" ? ["events", "articles"] : ["articles"];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow text-nobe">{ROLE_LABEL[role]}</p>
          <h1 className="font-display text-4xl uppercase leading-none">Admin</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:inline">{user?.email}</span>
          <Btn tone="ghost" onClick={logout}>Keluar</Btn>
        </div>
      </div>
      <InstallHint />
      <div className="mb-6 grid grid-cols-2 gap-3">
        {role !== "editor" ? <button type="button" onClick={() => startCreate("events")} className="rounded-2xl border-4 border-ink bg-ball p-4 text-left font-display text-lg uppercase leading-tight block-shadow-sm">
          + Bikin event
        </button> : null}
        <button type="button" onClick={() => startCreate("articles")} className="rounded-2xl border-4 border-ink bg-nobe p-4 text-left font-display text-lg uppercase leading-tight text-paper block-shadow-sm">
          + Artikel & foto
        </button>
      </div>
      <div role="tablist" className="mb-6 inline-flex rounded-full border-4 border-ink bg-paper p-1">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t);
              setCreate(0);
            }}
            className={`rounded-full px-4 py-2 text-sm font-extrabold uppercase sm:px-5 ${tab === t ? "bg-nobe text-paper" : ""}`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      {tab === "team" && role === "owner" ? (
        <TeamAdmin owner={user?.email ?? ""} />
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
