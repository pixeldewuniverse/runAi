"use client";

import { ART_GRID, ART_IDS, artLabel, artPixels, type ArtId } from "@/lib/deck/art";

function Art({ id, size }: { id: ArtId; size: number }) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${ART_GRID} ${ART_GRID}`} aria-hidden="true" shapeRendering="crispEdges">
      {artPixels(id).map((p) => (
        <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={1} height={1} fill={p.fill} />
      ))}
    </svg>
  );
}

const TILE = "grid shrink-0 place-items-center rounded-xl bg-[#080012] text-[11px] text-white/70";

export function ArtPicker({ value, onChange }: { value: ArtId; onChange: (id: ArtId) => void }) {
  return (
    <details>
      <summary className="flex cursor-pointer items-center gap-3 text-sm">
        <span className={`${TILE} size-12`}>{value === "kosong" ? "-" : <Art id={value} size={32} />}</span>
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
            {id === "kosong" ? "Tanpa" : <Art id={id} size={34} />}
          </button>
        ))}
      </div>
    </details>
  );
}
