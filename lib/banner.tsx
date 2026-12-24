import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { WORDMARK_H, WORDMARK_PATH, WORDMARK_W } from "@/components/Wordmark";
import { fetchDoc } from "./firestoreRest";
import { dateParts } from "./format";
import { FORMATS, type Format } from "./share";
import { SITE_URL } from "./site";
import { SEASON, type Player } from "./season";
import type { ClubEvent } from "./types";

/**
 * Bikin banner share dari data event/artikel. Hasilnya JPEG yang dijaga kecil
 * karena WhatsApp sering gak mau nampilin preview di atas ±300 kB.
 */
const GREEN = "#109b58";
const INK = "#141414";
const PAPER = "#fbfaf5";
const BALL = "#dff24b";
const HOST = SITE_URL.replace(/^https?:\/\//, "");

const fonts = Promise.all([
  readFile(join(process.cwd(), "assets/fonts/archivo-black.woff")),
  readFile(join(process.cwd(), "assets/fonts/archivo-bold.woff")),
  readFile(join(process.cwd(), "assets/fonts/climate-crisis.woff")),
  readFile(join(process.cwd(), "assets/fonts/graduate.ttf")),
]);
const cat = readFile(join(process.cwd(), "assets/kucing.png")).then((b) => `data:image/png;base64,${b.toString("base64")}`);

const wordmark = (color: string) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WORDMARK_W} ${WORDMARK_H}"><path fill="${color}" fill-rule="evenodd" d="${WORDMARK_PATH}"/></svg>`,
  ).toString("base64")}`;

/** Font banner cuma punya huruf latin, jadi emoji dibuang. */
const clean = (s: string, max: number) => {
  const t = s.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

type Pic = { src: string; w: number; h: number };

async function loadPic(id: string, maxW: number): Promise<Pic | null> {
  if (!id) return null;
  try {
    const d = await fetchDoc(`media/${id}`, 31536000);
    if (typeof d?.data !== "string" || !d.data) return null;
    const raw = Buffer.from(d.data, "base64");
    const { data, info } = await sharp(raw).resize({ width: maxW, withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer({ resolveWithObject: true });
    return { src: `data:image/jpeg;base64,${data.toString("base64")}`, w: info.width, h: info.height };
  } catch (e) {
    console.error("[banner] gambar gagal:", e);
    return null;
  }
}

async function toJpeg(node: React.ReactElement, format: Format): Promise<Response> {
  const { w, h } = FORMATS[format];
  const [black, bold, logo, varsity] = await fonts;
  const png = await new ImageResponse(node, {
    width: w,
    height: h,
    fonts: [
      { name: "Black", data: black, weight: 400, style: "normal" },
      { name: "Bold", data: bold, weight: 400, style: "normal" },
      { name: "Logo", data: logo, weight: 400, style: "normal" },
      { name: "Varsity", data: varsity, weight: 400, style: "normal" },
    ],
  }).arrayBuffer();
  const limit = format === "og" ? 280_000 : 1_500_000;
  let out: Buffer = Buffer.alloc(0);
  for (const quality of [88, 80, 70, 58, 45]) {
    out = await sharp(Buffer.from(png)).jpeg({ quality, mozjpeg: true }).toBuffer();
    if (out.length <= limit) break;
  }
  return new Response(new Uint8Array(out), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(out.length),
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

/** Ukuran gambar yang muat utuh di kotak (flyer gak pernah kepotong). */
function fit(p: Pic, maxW: number, maxH: number) {
  const k = Math.min(maxW / p.w, maxH / p.h);
  return { width: Math.round(p.w * k), height: Math.round(p.h * k) };
}

/**
 * Ukuran judul huruf logo: kata terpanjang harus muat selebar kotaknya, dan
 * barisnya gak lebih dari `rows`. Lebar hurufnya sekitar 0,95 x tingginya.
 */
function fitTitle(t: string, box: number, base: number, rows: number) {
  const longest = Math.max(...t.split(" ").map((x) => x.length));
  const lines = (size: number) => {
    let n = 1;
    let used = 0;
    for (const word of t.split(" ")) {
      const wide = (word.length + (used ? 1 : 0)) * size * 0.95;
      if (used && used + wide > box) {
        n += 1;
        used = word.length * size * 0.95;
      } else used += wide;
    }
    return n;
  };
  let size = Math.min(base, box / (longest * 0.95));
  while (size > 24 && lines(size) > rows) size -= 2;
  return Math.floor(size);
}

export type BannerData = { eyebrow: string; title: string; lines: string[]; imageId: string; cta: string };

export async function itemBanner(d: BannerData, format: Format): Promise<Response> {
  const { w, h } = FORMATS[format];
  const pic = await loadPic(d.imageId, 1000);
  const wide = format === "og";
  const story = format === "story";
  const title = clean(d.title, 90).toUpperCase();
  const lines = d.lines.map((l) => clean(l, wide ? 80 : 110)).filter(Boolean);
  const box = pic ? (wide ? fit(pic, 520, h - 88) : fit(pic, w - 160, story ? 880 : 610)) : null;
  // Story: atas dan bawah dikosongin karena ketutup tombol Instagram/WhatsApp.
  const size = fitTitle(title, wide ? w - 104 - (box ? box.width + 60 : 0) : w - 160, wide ? 66 : 88, wide ? 4 : 3);
  const pad = wide ? "44px 52px" : story ? "210px 80px 230px" : "56px 80px";

  return toJpeg(
    <div style={{ width: w, height: h, display: "flex", position: "relative", backgroundColor: GREEN, fontFamily: "Bold", color: PAPER }}>
      <div style={{ width: w, height: h, display: "flex", flexDirection: wide ? "row" : "column", alignItems: "center", justifyContent: wide ? "flex-start" : "space-between", padding: pad, gap: wide ? 48 : 28 }}>
        {wide ? null : <img src={wordmark(PAPER)} alt="" width={380} height={63} />}
        {pic && box ? <img src={pic.src} alt="" {...box} style={{ border: `6px solid ${INK}`, borderRadius: 24 }} /> : null}
        <div style={{ display: "flex", flexDirection: "column", flexGrow: wide ? 1 : 0, flexBasis: wide ? 0 : "auto", ...(wide ? { height: "100%" } : { width: "100%" }), justifyContent: wide ? "space-between" : "flex-start", alignItems: wide ? "flex-start" : "center", textAlign: wide ? "left" : "center", gap: 20 }}>
          {wide ? <img src={wordmark(PAPER)} alt="" width={250} height={42} /> : null}
          <div style={{ display: "flex", flexDirection: "column", alignItems: wide ? "flex-start" : "center", gap: 16, width: "100%" }}>
            <div style={{ display: "flex", fontSize: wide ? 24 : 32, color: BALL }}>{clean(d.eyebrow, 60).toUpperCase()}</div>
            <div style={{ display: "flex", justifyContent: wide ? "flex-start" : "center", fontFamily: "Logo", fontSize: size, lineHeight: 1.02, width: "100%" }}>{title}</div>
            {lines.map((l, i) => (
              <div key={i} style={{ display: "flex", fontSize: wide ? 28 : 36, lineHeight: 1.25 }}>{l}</div>
            ))}
          </div>
          <div style={{ display: "flex", backgroundColor: BALL, color: INK, border: `5px solid ${INK}`, borderRadius: 999, padding: wide ? "10px 26px" : "16px 36px", fontSize: wide ? 24 : 34 }}>{`${d.cta} ${HOST}`}</div>
        </div>
      </div>
    </div>,
    format,
  );
}

/** Banner katalog: daftar event yang akan datang. */
export async function catalogBanner(events: ClubEvent[], format: Format): Promise<Response> {
  const { w, h } = FORMATS[format];
  const wide = format === "og";
  const max = wide ? 3 : format === "feed" ? 4 : 5;
  const shown = events.slice(0, max);
  const pics = await Promise.all(shown.map((e) => loadPic(e.ogId || e.flyerId, 300)));
  const rowH = wide ? 122 : format === "feed" ? 158 : 178;
  const list = (
    <div style={{ display: "flex", flexDirection: "column", gap: wide ? 14 : 20, width: wide ? 660 : "100%" }}>
      {shown.map((e, i) => {
        const d = dateParts(e.date);
        const pic = pics[i];
        const sub = [d.weekday, e.time, e.location].filter(Boolean).join(" · ");
        return (
          <div key={e.slug} style={{ display: "flex", alignItems: "center", gap: 20, height: rowH, padding: 12, backgroundColor: PAPER, color: INK, border: `5px solid ${INK}`, borderRadius: 24 }}>
            {pic ? <img src={pic.src} alt="" width={Math.round((rowH - 34) * 0.8)} height={rowH - 34} style={{ objectFit: "cover", borderRadius: 12 }} /> : null}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: BALL, borderRadius: 12, padding: "8px 14px" }}>
              <div style={{ display: "flex", fontFamily: "Black", fontSize: wide ? 34 : 46, lineHeight: 1 }}>{d.day}</div>
              <div style={{ display: "flex", fontSize: wide ? 17 : 22 }}>{d.month}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, gap: 6 }}>
              <div style={{ display: "flex", fontFamily: "Black", fontSize: wide ? 25 : 34, lineHeight: 1.05 }}>{clean(e.title, 42).toUpperCase()}</div>
              <div style={{ display: "flex", fontSize: wide ? 20 : 26, color: "#4a4a45" }}>{clean(sub, 46)}</div>
            </div>
          </div>
        );
      })}
      {shown.length ? null : <div style={{ display: "flex", fontSize: wide ? 32 : 42 }}>Jadwal berikutnya lagi disiapin.</div>}
      {events.length > max ? <div style={{ display: "flex", fontSize: wide ? 22 : 30 }}>{`+${events.length - max} event lagi`}</div> : null}
    </div>
  );
  return toJpeg(
    <div style={{ width: w, height: h, display: "flex", flexDirection: wide ? "row" : "column", alignItems: wide ? "center" : "flex-start", justifyContent: "space-between", backgroundColor: GREEN, color: PAPER, fontFamily: "Bold", padding: wide ? "48px 52px" : format === "story" ? "220px 70px 240px" : "56px 70px", gap: 36 }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", ...(wide ? { height: "100%" } : {}), gap: 26 }}>
        <img src={wordmark(PAPER)} alt="" width={wide ? 270 : 400} height={wide ? 45 : 66} />
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Logo", fontSize: wide ? 58 : format === "feed" ? 92 : 112, lineHeight: 1 }}>
          <div style={{ display: "flex" }}>JADWAL</div>
          <div style={{ display: "flex", color: BALL }}>EVENT</div>
        </div>
        {wide ? <div style={{ display: "flex", fontSize: 21 }}>{HOST}/events</div> : null}
      </div>
      {list}
      {wide ? null : <div style={{ display: "flex", backgroundColor: BALL, color: INK, border: `5px solid ${INK}`, borderRadius: 999, padding: "16px 36px", fontSize: 34 }}>{`${HOST}/events`}</div>}
    </div>,
    format,
  );
}

/** Kartu pemain. Pemimpin klasemen dapat kartu kuning, sisanya hijau. */
export async function playerBanner(p: Player, format: Format): Promise<Response> {
  const { w, h } = FORMATS[format];
  const wide = format === "og";
  const story = format === "story";
  const top = p.rank === 1;
  const [bg, fg, panel] = top ? [BALL, INK, GREEN] : [GREEN, PAPER, BALL];
  const name = clean(p.name, 28).toUpperCase();
  const pad = wide ? 52 : 80;
  const textW = wide ? 640 : w - pad * 2;
  const artW = wide ? 430 : story ? 860 : 700;
  const artH = wide ? 470 : story ? 740 : 540;
  const stats = [["Poin", p.points], ["Menang", p.won], ["Main", p.played], ["Sesi", p.sessions]] as const;
  // Lengkungan logo, digambar sebagai SVG karena sudut lonjong gak didukung di sini.
  const arch = `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 500 395" preserveAspectRatio="none"><path d="M0 383V150C0 62 105 2 244 2S488 62 488 150V383Z" fill="${panel}" stroke="${INK}" stroke-width="7"/></svg>`,
  ).toString("base64")}`;
  const catW = Math.round(artH * 0.955);
  const art = (
    <div style={{ display: "flex", position: "relative", width: artW, height: artH, flexShrink: 0 }}>
      <img src={arch} alt="" width={artW} height={Math.round(artH * 0.86)} style={{ position: "absolute", left: 0, bottom: 0 }} />
      <img src={await cat} alt="" width={catW} height={artH} style={{ position: "absolute", left: Math.round((artW - catW) / 2), bottom: 8 }} />
    </div>
  );
  const text = (
    <div style={{ display: "flex", flexDirection: "column", width: textW, gap: wide ? 14 : 22 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 20 }}>
        <div style={{ display: "flex", fontFamily: "Varsity", fontSize: wide ? 130 : 190, lineHeight: 0.8 }}>{`#${p.rank}`}</div>
        <div style={{ display: "flex", fontSize: wide ? 26 : 38 }}>{`dari ${p.of} pemain, ${SEASON.name}`}</div>
      </div>
      <div style={{ display: "flex", fontFamily: "Logo", fontSize: fitTitle(name, textW, wide ? 92 : 150, 2), lineHeight: 1.02, marginTop: wide ? 10 : 16 }}>{name}</div>
      <div style={{ display: "flex", border: `5px solid ${INK}`, borderRadius: 18, overflow: "hidden", backgroundColor: PAPER, color: INK }}>
        {stats.map(([label, v], i) => (
          <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", flexGrow: 1, flexBasis: 0, padding: wide ? "14px 0 12px" : "26px 0 22px", ...(i ? { borderLeft: `4px solid ${INK}` } : {}) }}>
            <div style={{ display: "flex", fontFamily: "Varsity", fontSize: wide ? 50 : 82, lineHeight: 1 }}>{String(v)}</div>
            <div style={{ display: "flex", fontSize: wide ? 20 : 30, marginTop: 6 }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
  return toJpeg(
    <div style={{ width: w, height: h, display: "flex", flexDirection: wide ? "row" : "column", alignItems: "center", justifyContent: "space-between", backgroundColor: bg, color: fg, fontFamily: "Bold", padding: wide ? "48px 52px" : story ? "220px 80px 240px" : "52px 80px" }}>
      {wide ? null : <img src={wordmark(fg)} alt="" width={330} height={55} />}
      {wide ? null : art}
      {wide ? (
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <img src={wordmark(fg)} alt="" width={230} height={38} />
          {text}
        </div>
      ) : text}
      {wide ? art : <div style={{ display: "flex", fontSize: 32 }}>{`${HOST}/klasemen`}</div>}
    </div>,
    format,
  );
}
