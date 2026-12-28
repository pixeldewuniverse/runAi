"use client";

import Image from "next/image";
import { ART_IDS, artFile, artLabel, type ArtId } from "@/lib/deck/art";

const Art = ({ id, size }: { id: ArtId; size: number }) => (
  <Image src={artFile(id, "small")} width={size} height={size} alt="" unoptimized />
);

const TILE = "grid shrink-0 place-items-center rounded-xl bg-[#080012] text-[11px] text-white/70";

export function ArtPicker({ value, onChange }: { value: ArtId; onChange: (id: ArtId) => void }) {
  return (
    <details>
      <summary className="flex cursor-pointer items-center gap-3 text-sm">
        <span className={`${TILE} size-12`}>{value === "kosong" ? "-" : <Art id={value} size={40} />}</span>
        <span className="flex-1">
          <span className="block text-xs text-mute">Ilustrasi</span>
          {artLabel(value)}
        </span>
        <span className="font-medium underline underline-offset-4">Ganti</span>
      </summary>
      <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-8">
        {ART_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-label={artLabel(id)}
            title={artLabel(id)}
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={`${TILE} aspect-square ${value === id ? "outline-3 outline-offset-2 outline-violet" : ""}`}
          >
            {id === "kosong" ? "Tanpa" : <Art id={id} size={48} />}
          </button>
        ))}
      </div>
    </details>
  );
}
