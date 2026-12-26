"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, timeAgo, usePoll } from "@/lib/client";
import { DECK_STATUS } from "@/lib/labels";
import type { DeckRow } from "@/lib/types";
import { Button, Chip, ErrorNote, PageTitle, Section } from "./ui";

const KINDS = [
  { id: "proposal", label: "Proposal", hint: "Dibaca sendiri oleh klien, isinya lengkap." },
  { id: "presentasi", label: "Presentasi", hint: "Kamu bawakan langsung, teksnya sedikit." },
] as const;

export function DeckList() {
  const { data, error } = usePoll<DeckRow[]>("/api/deck", 5000);
  const router = useRouter();
  const [kind, setKind] = useState<DeckRow["kind"]>("proposal");
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setErr(null);
    try {
      const row = await api<DeckRow>("/api/deck", { method: "POST", json: { kind, brief } });
      router.push(`/deck/${row.id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <div>
      <PageTitle kicker="Deck Maker" title="Buat deck" />

      <div className="card p-4">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-paper-2 p-1" role="group" aria-label="Jenis deck">
          {KINDS.map((k) => (
            <button
              key={k.id}
              onClick={() => setKind(k.id)}
              aria-pressed={kind === k.id}
              className={`rounded-full py-2.5 text-sm font-medium transition ${kind === k.id ? "bg-ink text-paper" : "text-ink-2"}`}
            >
              {k.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-mute">{KINDS.find((k) => k.id === kind)?.hint}</p>
        <label htmlFor="brief" className="mt-4 block text-sm font-medium">
          Brief klien
        </label>
        <textarea
          id="brief"
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          rows={9}
          placeholder={
            "Klien: Kopi Senja, kedai kopi\nMasalah: belum punya website, pesanan lewat DM\nTarget: pelanggan bisa lihat menu dan reservasi\nLingkup: 5 halaman, 2 kali revisi\nDurasi: desain 1 minggu, bangun 2 minggu\nHarga: desain 3 juta, website 5 juta\nTermin: 50% di awal, 50% saat selesai"
          }
          className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-base outline-none focus:border-ink/40 md:text-sm"
        />
        <p className="mt-1.5 text-xs text-mute">
          Info yang belum ada bisa dilengkapi nanti. Brief dikirim ke penyedia AI, jadi jangan tulis nomor rekening atau KTP.
        </p>
        {err && <p className="mt-2 text-sm text-danger">{err}</p>}
        <Button className="mt-3 w-full" onClick={start} loading={busy} disabled={brief.trim().length < 20}>
          Buat outline
        </Button>
      </div>

      <Section title="Deck sebelumnya">
        {error && <ErrorNote>{error}</ErrorNote>}
        {data && data.length === 0 && <p className="text-sm text-mute">Belum ada deck.</p>}
        {data && data.length > 0 && (
          <ul className="card divide-y divide-line">
            {data.map((d) => (
              <li key={d.id}>
                <Link href={`/deck/${d.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-paper">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{d.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-mute">
                      {d.kind}, {timeAgo(d.created_at)}
                    </p>
                  </div>
                  <Chip tone={DECK_STATUS[d.status].tone}>{DECK_STATUS[d.status].label}</Chip>
                  <ChevronRight size={18} className="text-mute" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
