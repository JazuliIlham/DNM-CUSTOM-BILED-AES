'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { formatWIB } from '@/lib/format';
import type { ProductReview } from '@/lib/types';

export function ProductReviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [name, setName] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = async () => {
    const res = await fetch(`/api/reviews?product_id=${productId}`);
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
      setAvgRating(data.avg_rating || 0);
    }
  };

  useEffect(() => {
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_id: productId,
        customer_name: name,
        vehicle_info: vehicle,
        rating,
        comment,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setName('');
      setVehicle('');
      setComment('');
      setRating(5);
      loadReviews();
    }
  };

  return (
    <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-white">
          Ulasan &amp; Rating Pembeli ({reviews.length})
        </h2>
        {avgRating > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-400">
            <Star className="h-3.5 w-3.5 fill-current" />
            <span>{avgRating} / 5.0</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
        <p className="text-xs font-semibold text-zinc-300">Tulis Ulasan Anda</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            required
            type="text"
            placeholder="Nama Anda"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Kendaraan (mis. Vario 160)"
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
          />
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
          >
            <option value={5}>★★★★★ (5 - Sangat Puas)</option>
            <option value={4}>★★★★☆ (4 - Puas)</option>
            <option value={3}>★★★☆☆ (3 - Cukup)</option>
            <option value={2}>★★☆☆☆ (2 - Kurang)</option>
            <option value={1}>★☆☆☆☆ (1 - Kecewa)</option>
          </select>
        </div>
        <textarea
          required
          rows={2}
          placeholder="Bagikan pengalaman pemasangan atau hasil sinar BiLED..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-sky-400"
        >
          {submitting ? 'Mengirim...' : 'Kirim Ulasan'}
        </button>
      </form>

      <div className="mt-4 space-y-3">
        {reviews.length === 0 ? (
          <p className="text-xs text-zinc-500">Belum ada ulasan untuk produk ini.</p>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <p className="font-bold text-white">
                  {r.customer_name}{' '}
                  <span className="font-normal text-zinc-400">· {r.vehicle_info}</span>
                </p>
                <span className="text-amber-400">
                  {'★'.repeat(r.rating)}
                  {'☆'.repeat(5 - r.rating)}
                </span>
              </div>
              <p className="mt-1.5 text-zinc-300">{r.comment}</p>
              <p className="mt-1 text-[10px] text-zinc-500">{formatWIB(r.created_at)}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
