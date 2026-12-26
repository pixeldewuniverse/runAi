import { after, connection } from "next/server";
import { z } from "zod";
import { body, fail, ok } from "@/lib/api";
import { createDeck, deckError, runOutline } from "@/lib/pipeline/deck";
import { db } from "@/lib/store";

export const maxDuration = 300;

export async function GET() {
  await connection();
  try {
    return ok(await db().list("decks", { order: { column: "created_at", ascending: false }, limit: 50 }));
  } catch (err) {
    return fail(deckError(err), 500);
  }
}

const Create = z.object({
  kind: z.enum(["proposal", "presentasi"]),
  brief: z.string().trim().min(20, "Ceritakan kebutuhan klien minimal 20 karakter").max(6000, "Brief terlalu panjang, maksimal 6.000 karakter"),
});

export async function POST(req: Request) {
  try {
    const { kind, brief } = Create.parse(await body(req));
    const row = await createDeck(kind, brief);
    after(() => runOutline(row.id));
    return ok(row, { status: 201 });
  } catch (err) {
    return fail(deckError(err));
  }
}
