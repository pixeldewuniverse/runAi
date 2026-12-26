import type { Metadata } from "next";
import { DeckList } from "@/components/DeckList";

export const metadata: Metadata = { title: "Deck" };

export default function Page() {
  return <DeckList />;
}
