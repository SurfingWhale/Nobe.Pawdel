import { itemBanner, playerBanner } from "@/lib/banner";
import { getArticle, getEvent, listArticles } from "@/lib/firestoreRest";
import { dateParts, eventState, formatIsoDate } from "@/lib/format";
import { getPlayer } from "@/lib/season";
import { isFormat } from "@/lib/share";

/** Banner satu event/artikel/pemain: /share/events/<slug>/og|feed|story */
export async function GET(_req: Request, ctx: { params: Promise<{ kind: string; slug: string; format: string }> }) {
  const { kind, slug, format } = await ctx.params;
  if (isFormat(format)) {
    if (kind === "events") {
      const ev = await getEvent(slug);
      if (ev) {
        const open = ev.status === "open" && eventState(ev.date, ev.time) !== "done";
        return itemBanner(
          {
            eyebrow: `${dateParts(ev.date).full}`,
            title: ev.title,
            lines: [ev.time ? `Jam ${ev.time}` : "", ev.location],
            imageId: ev.flyerId,
            cta: open ? "Daftar di" : "Lihat di",
          },
          format,
        );
      }
    }
    if (kind === "pemain") {
      const p = getPlayer(await listArticles(), slug);
      if (p) return playerBanner(p, format);
    }
    if (kind === "articles") {
      const a = await getArticle(slug);
      if (a)
        return itemBanner(
          { eyebrow: formatIsoDate(a.publishedAt), title: a.title, lines: [a.excerpt], imageId: a.coverId, cta: "Baca di" },
          format,
        );
    }
  }
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
}
