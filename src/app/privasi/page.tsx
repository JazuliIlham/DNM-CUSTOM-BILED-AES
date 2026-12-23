export default function PrivasiPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-white">
        Kebijakan Privasi (Selaras UU PDP No. 27/2022)
      </h1>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-300">
        <p>
          DNMCUSTOM hanya mengumpulkan data yang diperlukan untuk memproses pesanan,
          pengiriman, dan penjadwalan bengkel (nama, nomor WhatsApp, alamat pengiriman,
          serta data kendaraan).
        </p>
        <p>
          Bukti transfer disimpan secara privat dan hanya dapat diakses oleh staf
          berwenang untuk verifikasi pembayaran. Kami tidak membagikan data pribadi
          Anda kepada pihak ketiga di luar kebutuhan ekspedisi dan gerbang pembayaran.
        </p>
      </div>
    </div>
  );
}
