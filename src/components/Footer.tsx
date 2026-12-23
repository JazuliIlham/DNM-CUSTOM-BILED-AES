import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-zinc-900 bg-black text-zinc-400">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <h3 className="text-base font-bold text-white">DNMCUSTOM</h3>
          <p className="mt-2 text-sm leading-relaxed">
            Toko spesialis lampu BiLED AES, Laser, Shroud, dan Relay Set sekaligus
            bengkel pemasangan profesional (2 Bay, Sesi 09:00–12:00 &amp; 13:30–16:30 WIB).
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Informasi &amp; Kebijakan</h4>
          <ul className="mt-2 space-y-1.5 text-sm">
            <li>
              <Link href="/tentang" className="hover:text-sky-400">
                Tentang Kami
              </Link>
            </li>
            <li>
              <Link href="/kontak" className="hover:text-sky-400">
                Kontak &amp; Lokasi
              </Link>
            </li>
            <li>
              <Link href="/garansi" className="hover:text-sky-400">
                Kebijakan Garansi
              </Link>
            </li>
            <li>
              <Link href="/retur" className="hover:text-sky-400">
                Syarat Retur &amp; Refund
              </Link>
            </li>
            <li>
              <Link href="/panduan" className="hover:text-sky-400">
                Panduan Kelistrikan &amp; Cut-off
              </Link>
            </li>
            <li>
              <Link href="/privasi" className="hover:text-sky-400">
                Kebijakan Privasi (UU PDP)
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Operasional Bengkel</h4>
          <p className="mt-2 text-sm">
            Jam Buka: Senin – Sabtu
            <br />
            Sesi 1: 09:00 – 12:00 WIB
            <br />
            Sesi 2: 13:30 – 16:30 WIB
          </p>
        </div>
      </div>
      <div className="border-t border-zinc-900 py-4 text-center text-xs text-zinc-600">
        © 2026 DNMCUSTOM. Harga &amp; stok contoh dapat berubah sesuai konfirmasi supplier.
      </div>
    </footer>
  );
}
