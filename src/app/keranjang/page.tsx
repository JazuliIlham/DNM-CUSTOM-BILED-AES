'use client';

import Link from 'next/link';
import { Trash2, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/CartContext';
import { formatRupiah } from '@/lib/format';

export default function KeranjangPage() {
  const { items, updateQuantity, removeItem } = useCart();

  const subtotal = items.reduce(
    (sum, i) =>
      sum + (i.price + (i.is_install_package ? i.install_fee : 0)) * i.quantity,
    0
  );

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-zinc-600" />
        <h1 className="mt-4 text-xl font-bold text-white">Keranjang Masih Kosong</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Pilih produk BiLED AES atau paket pemasangan terlebih dahulu.
        </p>
        <Link
          href="/katalog"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-sky-400"
        >
          Jelajahi Katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-white">Keranjang Belanja</h1>

      <div className="mt-6 space-y-3">
        {items.map((item) => (
          <div
            key={`${item.variant_id}-${item.is_install_package}`}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-3">
              {item.image_url && (
                <img
                  src={item.image_url}
                  alt={item.product_name}
                  className="h-16 w-16 rounded-xl object-cover"
                />
              )}
              <div>
                <Link
                  href={`/produk/${item.slug}`}
                  className="text-sm font-bold text-white hover:text-sky-400"
                >
                  {item.product_name}
                </Link>
                <p className="text-xs text-zinc-400">
                  Varian: {item.variant_name} ({item.unit_label})
                </p>
                {item.is_install_package && (
                  <span className="mt-1 inline-block rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-400">
                    Paket + Pasang (+{formatRupiah(item.install_fee)}/unit)
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-950">
                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(
                      item.variant_id,
                      item.is_install_package,
                      item.quantity - 1
                    )
                  }
                  className="px-3 py-1.5 text-sm font-bold text-white"
                >
                  -
                </button>
                <span className="px-3 text-sm font-semibold text-white">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(
                      item.variant_id,
                      item.is_install_package,
                      item.quantity + 1
                    )
                  }
                  className="px-3 py-1.5 text-sm font-bold text-white"
                >
                  +
                </button>
              </div>

              <p className="min-w-[100px] text-right text-sm font-bold text-white">
                {formatRupiah(
                  (item.price + (item.is_install_package ? item.install_fee : 0)) *
                    item.quantity
                )}
              </p>

              <button
                type="button"
                onClick={() => removeItem(item.variant_id, item.is_install_package)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                aria-label="Hapus item"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col items-end justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs text-zinc-400">Subtotal (sebelum ongkir)</p>
          <p className="text-2xl font-extrabold text-white">
            {formatRupiah(subtotal)}
          </p>
        </div>
        <Link
          href="/checkout"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3.5 text-sm font-bold text-zinc-950 hover:bg-sky-400 sm:w-auto"
        >
          Lanjut ke Checkout <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
