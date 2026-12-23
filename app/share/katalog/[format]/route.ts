import { catalogBanner } from "@/lib/banner";
import { listEvents, splitEvents } from "@/lib/firestoreRest";
import { todayJakarta } from "@/lib/format";
import { isFormat } from "@/lib/share";

/** Banner jadwal event: /share/katalog/og|feed|story */
export async function GET(_req: Request, ctx: { params: Promise<{ format: string }> }) {
  const { format } = await ctx.params;
  if (!isFormat(format)) return new Response("Not found", { status: 404 });
  const { upcoming } = splitEvents(await listEvents(), todayJakarta());
  return catalogBanner(upcoming, format);
}
