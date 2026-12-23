const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];
const BULAN_PANJANG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** "2026-12-27" → Date lokal tanpa geser zona waktu. */
function parseYmd(ymd: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function dateParts(ymd: string) {
  const d = parseYmd(ymd);
  if (!d) return { day: "--", month: "---", weekday: "", full: ymd };
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: BULAN[d.getMonth()].toUpperCase(),
    weekday: HARI[d.getDay()],
    full: `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`,
  };
}

export function formatIsoDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`;
}

/** Tanggal hari ini di Jakarta, format YYYY-MM-DD. */
export function todayJakarta(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Posisi event sekarang (jam Jakarta). Jam selesai dibaca dari "19:00-21:00";
 * kalau cuma jam mulai, dianggap selesai pas ganti hari.
 */
export function eventState(ymd: string, time: string, now = new Date()): "soon" | "live" | "done" {
  const today = todayJakarta(now);
  if (ymd !== today) return ymd < today ? "done" : "soon";
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format(now);
  const [start, end] = [...time.matchAll(/(\d{1,2})[:.](\d{2})/g)].map((m) => `${m[1].padStart(2, "0")}:${m[2]}`);
  if (!start || clock < start) return "soon";
  return end && end > start && clock >= end ? "done" : "live";
}

/** Label hitung mundur dari tanggal event: "Malam ini", "Besok", "3 hari lagi". */
export function countdownLabel(ymd: string, time: string, today: string): string {
  const a = parseYmd(ymd);
  const b = parseYmd(today);
  if (!a || !b) return "";
  const days = Math.round((a.getTime() - b.getTime()) / 86_400_000);
  if (days < 0) return "Selesai";
  if (days === 0) {
    const state = eventState(ymd, time);
    if (state !== "soon") return state === "live" ? "Lagi main" : "Selesai";
  }
  if (days === 0) return Number(time.slice(0, 2)) >= 18 ? "Malam ini" : "Hari ini";
  return days === 1 ? "Besok" : `${days} hari lagi`;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
