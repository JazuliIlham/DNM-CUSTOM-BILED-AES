export default function GaransiPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-white">Kebijakan Garansi DNMCUSTOM</h1>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-300">
        <p>
          Semua unit BiLED AES dan lampu laser yang dibeli di DNMCUSTOM dilengkapi
          garansi resmi sesuai masa garansi masing-masing produk/varian (tertera di
          halaman detail produk).
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Wajib menyertakan video unboxing tanpa jeda saat paket diterima.</li>
          <li>Garansi berlaku untuk kerusakan fungsi LED/driver bawaan pabrik.</li>
          <li>
            Klaim gugur apabila terjadi salah pasang kelistrikan (tanpa relay set yang
            dianjurkan), korsleting, terendam air melebihi batas rating, atau segel rusak.
          </li>
        </ul>
      </div>
    </div>
  );
}
