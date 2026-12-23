'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

export default function StaffLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Login gagal');
      setLoading(false);
      return;
    }

    if (data.user.role === 'admin') {
      router.push('/admin');
    } else {
      router.push('/workshop/bookings');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
        <div className="flex items-center gap-2 text-sky-400">
          <Lock className="h-5 w-5" />
          <h1 className="text-xl font-extrabold text-white">Login Staf DNMCUSTOM</h1>
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Masuk sebagai Admin / Owner atau Teknisi Bengkel.
        </p>

        {error && (
          <p className="mt-3 rounded-lg bg-rose-500/15 p-2.5 text-xs text-rose-300">
            {error}
          </p>
        )}

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-zinc-300">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@dnmcustom.id"
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-300">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-sky-500 py-3 text-sm font-bold text-zinc-950 hover:bg-sky-400 disabled:opacity-50"
          >
            {loading ? 'Memeriksa...' : 'Masuk'}
          </button>
        </form>

        <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-[11px] text-zinc-400">
          <p className="font-semibold text-zinc-300">Akun Demo (MVP):</p>
          <p>Admin: admin@dnmcustom.id / admin123</p>
          <p>Teknisi: teknisi@dnmcustom.id / teknisi123</p>
        </div>
      </div>
    </div>
  );
}
