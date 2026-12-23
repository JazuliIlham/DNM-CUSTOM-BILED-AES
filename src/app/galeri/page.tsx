import Link from 'next/link';
import { readDb } from '@/lib/store';

export default async function GaleriPage({
  searchParams,
}: {
  searchParams: Promise<{ beam?: string; vehicle?: string }>;
}) {
  const sp = await searchParams;
  const beamFilter = sp.beam || 'all';
  const vehicleFilter = sp.vehicle || 'all';

  const db = readDb();
  const mediaList = db.media
    .filter((m) => m.type === 'low_beam' || m.type === 'high_beam' || m.type === 'installed')
    .filter((m) => (beamFilter === 'all' ? true : m.type === beamFilter))
    .filter((m) => (vehicleFilter === 'all' ? true : m.vehicle_tag === vehicleFilter));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
        Galeri Hasil Pasang &amp; Sorotan Beam
      </h1>
      <p className="mt-1 text-sm text-zinc-400">
        Dokumentasi asli hasil pemasangan dan cut-off BiLED AES di bengkel DNMCUSTOM.
      </p>

      {/* Filter FR-05 */}
      <div className="mt-5 flex flex-wrap gap-2">
        {[
          { label: 'Semua Beam', beam: 'all', vehicle: vehicleFilter },
          { label: 'Low Beam', beam: 'low_beam', vehicle: vehicleFilter },
          { label: 'High Beam', beam: 'high_beam', vehicle: vehicleFilter },
          { label: 'Motor', beam: beamFilter, vehicle: 'motor' },
          { label: 'Mobil', beam: beamFilter, vehicle: 'mobil' },
        ].map((f, idx) => (
          <Link
            key={idx}
            href={`/galeri?beam=${f.beam}&vehicle=${f.vehicle}`}
            className="rounded-full border border-zinc-800 bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:border-sky-500 hover:text-sky-400"
          >
            {f.label}
          </Link>
        ))}
        {(beamFilter !== 'all' || vehicleFilter !== 'all') && (
          <Link
            href="/galeri"
            className="rounded-full bg-zinc-800 px-4 py-1.5 text-xs font-semibold text-zinc-300"
          >
            Reset Filter
          </Link>
        )}
      </div>

      {mediaList.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
          Belum ada foto untuk filter ini.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mediaList.map((m) => {
            const product = db.products.find((p) => p.id === m.product_id);
            return (
              <div
                key={m.id}
                className="group overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-sky-500/50 hover:shadow-xl hover:shadow-sky-500/10"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-zinc-800">
                  <img
                    src={m.url}
                    alt={m.caption}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <span className="rounded bg-zinc-950/85 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-400">
                      {m.type.replace('_', ' ')}
                    </span>
                    {m.vehicle_tag && (
                      <span className="rounded bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-950">
                        {m.vehicle_tag}
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-sm font-bold text-white">{m.caption}</p>
                  {product && (
                    <Link
                      href={`/produk/${product.slug}`}
                      className="mt-1 inline-block text-xs text-sky-400 hover:underline"
                    >
                      Lihat Produk: {product.name} →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
