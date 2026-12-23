'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Clock, Mail, MessageCircle, Send } from 'lucide-react';

export default function KontakPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Konsultasi Produk BiLED AES');
  const [message, setMessage] = useState('');

  const waNumber = '6285895695273';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Halo DNMCUSTOM,\nNama: ${name}\nNo. WA: ${phone}\nTopik: ${subject}\nPesan: ${message}`;
    window.open(
      `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-xs text-zinc-500">
        <Link href="/" className="hover:text-zinc-300">
          Beranda
        </Link>{' '}
        / <span className="font-semibold text-sky-400">Kontak</span>
      </div>

      <div className="mt-4">
        <h1 className="text-3xl font-extrabold text-white">Hubungi DNMCUSTOM</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Konsultasikan kebutuhan lampu BiLED AES, cek kecocokan kendaraan, atau
          jadwalkan pemasangan di bengkel kami.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        {/* Info Kontak */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400">
              Informasi Bengkel
            </h2>
            <div className="mt-4 space-y-4 text-sm text-zinc-300">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                <div>
                  <p className="font-bold text-white">Alamat Workshop</p>
                  <p className="text-xs text-zinc-400">
                    Bengkel DNMCUSTOM — Spesialis Retrofit &amp; BiLED AES
                    (Silakan sesuaikan alamat lengkap Anda di sini)
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-bold text-white">WhatsApp Admin</p>
                  <a
                    href={`https://wa.me/${waNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-emerald-400 hover:underline"
                  >
                    +62 858-9569-5273
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                <div>
                  <p className="font-bold text-white">Email</p>
                  <p className="text-xs text-zinc-400">admin@dnmcustom.id</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="font-bold text-white">Jam Operasional</p>
                  <p className="text-xs text-zinc-400">
                    Senin – Sabtu
                    <br />
                    Sesi 1: 09:00 – 12:00 WIB
                    <br />
                    Sesi 2: 13:30 – 16:30 WIB
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form Pesan */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 lg:col-span-3"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <MessageCircle className="h-5 w-5 text-emerald-400" /> Kirim Pesan via
            WhatsApp
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-zinc-300">
                Nama Lengkap *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Anda"
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300">
                Nomor WhatsApp *
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-300">Topik</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            >
              <option>Konsultasi Produk BiLED AES</option>
              <option>Cek Kecocokan Kendaraan</option>
              <option>Booking Pemasangan Bengkel</option>
              <option>Klaim Garansi / Retur</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-300">Pesan *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis tipe kendaraan, tahun, atau pertanyaan Anda..."
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
          >
            <Send className="h-4 w-4" /> Kirim ke WhatsApp Admin
          </button>
        </form>
      </div>
    </div>
  );
}
