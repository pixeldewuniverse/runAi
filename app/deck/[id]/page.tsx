import { Suspense } from "react";
import { DeckRoom } from "@/components/DeckRoom";

export default function Page({ params }: PageProps<"/deck/[id]">) {
  return (
    <Suspense fallback={<div className="card shimmer h-64" />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/deck/[id]">["params"] }) {
  const { id } = await params;
  return <DeckRoom id={id} />;
}
