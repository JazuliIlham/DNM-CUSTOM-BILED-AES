'use client';

import React, { useState } from 'react';
import { MessageCircle, X, Wrench, ShoppingBag } from 'lucide-react';

export function FloatingWhatsApp() {
  const [open, setOpen] = useState(false);
  const waNumber = '6285895695273';

  const contacts = [
    {
      title: 'Admin Toko',
      subtitle: 'Konsultasi produk, stok & order',
      icon: ShoppingBag,
      text: 'Halo Admin DNMCUSTOM, saya ingin bertanya tentang produk BiLED AES.',
    },
    {
      title: 'Booking Bengkel',
      subtitle: 'Jadwal pasang & cek kompatibilitas',
      icon: Wrench,
      text: 'Halo DNMCUSTOM, saya ingin konsultasi pemasangan BiLED di bengkel.',
    },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 w-72 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
          <div className="bg-emerald-600 p-4 text-white">
            <div className="flex items-center gap-2">
              <svg
                viewBox="0 0 32 32"
                className="h-5 w-5 fill-current"
                aria-hidden="true"
              >
                <path d="M16.002 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.652 1.784 6.678L2.667 29.333l6.835-1.753A13.27 13.27 0 0 0 16.002 29.333C23.362 29.333 29.335 23.36 29.335 16S23.362 2.667 16.002 2.667zm7.775 18.895c-.324.912-1.883 1.744-2.616 1.853-.672.1-1.522.142-2.456-.155-.568-.18-1.298-.421-2.228-.824-3.918-1.691-6.477-5.643-6.673-5.904-.195-.261-1.594-2.121-1.594-4.047 0-1.925 1.008-2.872 1.366-3.263.358-.391.781-.489 1.041-.489.261 0 .521.002.749.013.241.011.563-.091.881.672.326.783 1.106 2.701 1.203 2.897.098.195.163.424.033.685-.13.261-.195.424-.391.652-.195.228-.411.51-.586.685-.195.195-.399.407-.171.798.228.391 1.013 1.672 2.176 2.709 1.495 1.333 2.755 1.746 3.146 1.941.391.195.619.163.847-.098.228-.261.977-1.14 1.238-1.531.261-.391.521-.326.879-.195.358.13 2.279 1.075 2.67 1.27.391.195.652.293.749.456.098.163.098.945-.226 1.857z" />
              </svg>
              <h3 className="text-sm font-bold">Start a Conversation</h3>
            </div>
            <p className="mt-1 text-xs text-emerald-50">
              Halo! Hubungi kami melalui kontak WhatsApp di bawah ini:
            </p>
          </div>
          <div className="space-y-2 p-3">
            <p className="px-1 text-[11px] text-zinc-400">
              Tim kami biasanya membalas dalam beberapa menit.
            </p>
            {contacts.map((c) => {
              const Icon = c.icon;
              return (
                <a
                  key={c.title}
                  href={`https://wa.me/${waNumber}?text=${encodeURIComponent(c.text)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3 transition hover:border-emerald-500/50 hover:bg-zinc-800/70"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">{c.title}</p>
                      <p className="text-[10px] text-zinc-400">{c.subtitle}</p>
                    </div>
                  </div>
                  <MessageCircle className="h-4 w-4 text-emerald-400" />
                </a>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        {!open && (
          <div className="hidden rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-800 shadow-lg sm:block">
            Butuh Bantuan? <strong className="font-bold">Chat sekarang!</strong>
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Hubungi via WhatsApp"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#25D366]/30 transition hover:scale-105 hover:bg-[#20bd5a]"
        >
          {open ? (
            <X className="h-6 w-6" />
          ) : (
            <svg
              viewBox="0 0 32 32"
              className="h-7 w-7 fill-current"
              aria-hidden="true"
            >
              <path d="M16.002 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.652 1.784 6.678L2.667 29.333l6.835-1.753A13.27 13.27 0 0 0 16.002 29.333C23.362 29.333 29.335 23.36 29.335 16S23.362 2.667 16.002 2.667zm7.775 18.895c-.324.912-1.883 1.744-2.616 1.853-.672.1-1.522.142-2.456-.155-.568-.18-1.298-.421-2.228-.824-3.918-1.691-6.477-5.643-6.673-5.904-.195-.261-1.594-2.121-1.594-4.047 0-1.925 1.008-2.872 1.366-3.263.358-.391.781-.489 1.041-.489.261 0 .521.002.749.013.241.011.563-.091.881.672.326.783 1.106 2.701 1.203 2.897.098.195.163.424.033.685-.13.261-.195.424-.391.652-.195.228-.411.51-.586.685-.195.195-.399.407-.171.798.228.391 1.013 1.672 2.176 2.709 1.495 1.333 2.755 1.746 3.146 1.941.391.195.619.163.847-.098.228-.261.977-1.14 1.238-1.531.261-.391.521-.326.879-.195.358.13 2.279 1.075 2.67 1.27.391.195.652.293.749.456.098.163.098.945-.226 1.857z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
