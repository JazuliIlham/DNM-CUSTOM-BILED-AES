'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingCart, User, Wrench } from 'lucide-react';
import { useCart } from './CartContext';

const NAV_LINKS = [
  { href: '/katalog', label: 'Katalog' },
  { href: '/paket-custom', label: 'Paket Custom' },
  { href: '/galeri', label: 'Galeri' },
  { href: '/tentang', label: 'Tentang Kami' },
  { href: '/kontak', label: 'Kontak' },
  { href: '/panduan', label: 'Panduan' },
  { href: '/garansi', label: 'Garansi' },
];

export function Navbar() {
  const { totalItems } = useCart();
  const pathname = usePathname();
  const [customerName, setCustomerName] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/customer/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setCustomerName(d?.customer?.name || null))
      .catch(() => setCustomerName(null));
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-900 bg-black/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/images/dnmcustom-logo.jpg"
            alt="DNMCUSTOM Logo"
            className="h-9 w-9 rounded-lg border border-zinc-700 object-cover"
          />
          <div>
            <span className="block text-base font-bold tracking-tight text-white">
              DNMCUSTOM
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wider text-sky-400">
              BiLED AES &amp; Workshop
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-300 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition ${
                  isActive
                    ? 'font-bold text-sky-400'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/akun"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <User className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">
              {customerName ? customerName.split(' ')[0] : 'Masuk / Daftar'}
            </span>
          </Link>
          <Link
            href="/katalog"
            className="hidden rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 md:inline-flex items-center gap-1.5"
          >
            <Wrench className="h-3.5 w-3.5 text-amber-400" />
            Booking Pasang
          </Link>
          <Link
            href="/keranjang"
            className="relative flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-sky-400"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Keranjang</span>
            {totalItems > 0 && (
              <span className="ml-0.5 rounded-full bg-zinc-950 px-1.5 py-0.5 text-[10px] font-bold text-sky-400">
                {totalItems}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
