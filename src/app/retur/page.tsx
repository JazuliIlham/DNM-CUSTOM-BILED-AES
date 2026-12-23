export default function ReturPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-white">Syarat Retur &amp; Refund</h1>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-300">
        <p>
          Pengajuan retur atau refund dapat dilakukan melalui admin WhatsApp dengan
          menyertakan kode pesanan dan bukti video unboxing.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Batas waktu pengajuan tukar unit: maksimal 3x24 jam setelah barang diterima.</li>
          <li>Refund penuh/sebagian diproses maksimal 2 hari kerja setelah verifikasi.</li>
          <li>
            Untuk pembatalan booking pasang, silakan hubungi admin minimal H-1 sebelum
            jadwal sesi bengkel.
          </li>
        </ul>
      </div>
    </div>
  );
}
