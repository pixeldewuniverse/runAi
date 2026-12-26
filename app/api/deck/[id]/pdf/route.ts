import type { NextRequest } from "next/server";
import { fail } from "@/lib/api";
import { blockers } from "@/lib/deck/gaps";
import { renderDeck } from "@/lib/deck/pdf";
import { db } from "@/lib/store";

export const maxDuration = 60;

/** Final PDF by default; refuses while data is missing. `?draf=1` renders with the gaps marked. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/deck/[id]/pdf">) {
  const { id } = await ctx.params;
  const draft = req.nextUrl.searchParams.get("draf") === "1";
  try {
    const row = await db().get("decks", id);
    if (!row?.deck) return fail("Deck belum jadi", 404);
    const open = blockers(row.deck);
    if (open.length && !draft) return fail(`Lengkapi dulu: ${open.join(", ")}`, 409);
    const pdf = await renderDeck(row.deck, draft);
    return new Response(new Uint8Array(pdf), {
      headers: { "content-type": "application/pdf", "content-disposition": "inline", "cache-control": "private, no-store" },
    });
  } catch (err) {
    return fail(err, 422);
  }
}
