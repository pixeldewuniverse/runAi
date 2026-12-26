import { after, connection } from "next/server";
import { z } from "zod";
import { body, fail, ok } from "@/lib/api";
import { approveOutline, deckError, retryDeck, reviseDeck, runOutline, runSlides, saveDeck } from "@/lib/pipeline/deck";
import { DeckOutlineSchema, StoredDeckSchema } from "@/lib/schemas";
import { db } from "@/lib/store";
import type { DeckRow } from "@/lib/types";
import { sweepStale } from "@/lib/watchdog";

export const maxDuration = 300;

export async function GET(_req: Request, ctx: RouteContext<"/api/deck/[id]">) {
  await connection();
  const { id } = await ctx.params;
  await sweepStale();
  try {
    const row = await db().get("decks", id);
    return row ? ok(row) : fail("Deck tidak ditemukan", 404);
  } catch (err) {
    return fail(deckError(err), 500);
  }
}

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), outline: DeckOutlineSchema }),
  z.object({ action: z.literal("revise"), note: z.string().trim().min(3, "Tulis apa yang perlu diubah") }),
  z.object({ action: z.literal("save"), deck: StoredDeckSchema }),
  z.object({ action: z.literal("retry") }),
]);

/** Run whichever agent step the deck is now waiting for. */
function resume(row: DeckRow) {
  after(() => (row.status === "outlining" ? runOutline(row.id) : runSlides(row.id)));
  return ok(row);
}

export async function POST(req: Request, ctx: RouteContext<"/api/deck/[id]">) {
  const { id } = await ctx.params;
  try {
    const a = Action.parse(await body(req));
    switch (a.action) {
      case "approve":
        if (!a.outline.slides.length || a.outline.slides.length > 15) throw new Error("Outline harus berisi 1-15 slide");
        return resume(await approveOutline(id, a.outline));
      case "revise":
        return resume(await reviseDeck(id, a.note));
      case "retry":
        return resume(await retryDeck(id));
      case "save":
        if (!a.deck.slides.length || a.deck.slides.length > 20) throw new Error("Deck harus berisi 1-20 slide");
        return ok(await saveDeck(id, a.deck));
    }
  } catch (err) {
    return fail(err);
  }
}
