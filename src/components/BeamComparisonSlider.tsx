'use client';

import React, { useState } from 'react';

export function BeamComparisonSlider({
  lowBeamUrl,
  highBeamUrl,
}: {
  lowBeamUrl: string;
  highBeamUrl: string;
}) {
  const [pos, setPos] = useState(50);

  return (
    <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">
            Simulasi Perbandingan Sorotan Beam
          </h2>
          <p className="text-xs text-zinc-400">
            Geser slider untuk membandingkan fokus Low Beam (kiri) vs High Beam (kanan).
          </p>
        </div>
        <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-400">
          {pos}% Low / {100 - pos}% High
        </span>
      </div>

      <div className="relative mt-4 aspect-[16/9] w-full overflow-hidden rounded-xl border border-zinc-800 bg-black select-none">
        <img
          src={highBeamUrl}
          alt="High Beam"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={lowBeamUrl}
            alt="Low Beam"
            className="h-full w-full object-cover"
          />
        </div>

        <div
          className="absolute bottom-0 top-0 w-0.5 bg-sky-400 shadow-[0_0_10px_#38bdf8]"
          style={{ left: `${pos}%` }}
        />

        <span className="absolute left-3 top-3 rounded bg-zinc-950/80 px-2.5 py-1 text-[11px] font-bold text-sky-400">
          LOW BEAM
        </span>
        <span className="absolute right-3 top-3 rounded bg-zinc-950/80 px-2.5 py-1 text-[11px] font-bold text-amber-400">
          HIGH BEAM
        </span>

        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Perbandingan Low Beam dan High Beam"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </section>
  );
}
