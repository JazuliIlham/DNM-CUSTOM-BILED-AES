import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/components/CartContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloatingWhatsApp } from '@/components/FloatingWhatsApp';

export const metadata: Metadata = {
  title: 'DNMCUSTOM — Jual Lampu BiLED AES & Booking Pasang Bengkel',
  description:
    'Toko resmi lampu BiLED AES, Laser, Shroud, Relay Set dengan cek kompatibilitas kendaraan dan booking pemasangan langsung di bengkel DNMCUSTOM.',
  icons: {
    icon: '/images/dnmcustom-logo.jpg',
    apple: '/images/dnmcustom-logo.jpg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body
        className="relative min-h-screen bg-black font-sans text-zinc-100 antialiased"
      >
        {/* Global subtle grid & BiLED ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:44px_44px] opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -left-32 top-20 -z-10 h-96 w-96 rounded-full bg-lime-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -right-32 bottom-20 -z-10 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl"
        />

        <CartProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <FloatingWhatsApp />
          </div>
        </CartProvider>
      </body>
    </html>
  );
}
