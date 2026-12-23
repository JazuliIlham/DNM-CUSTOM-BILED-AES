export default function PanduanPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-white">
        Panduan Kelistrikan &amp; Cut-off BiLED
      </h1>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-300">
        <p>
          Pemasangan proyektor BiLED membutuhkan arus DC 12V yang stabil. Gunakan selalu
          kabel relay set dengan sekring pengaman langsung dari aki agar tidak membebani
          saklar bawaan kendaraan.
        </p>
        <p>
          Atur ketinggian cut-off RHD (Right-Hand Drive) sejajar atau sedikit di bawah
          garis horizontal lampu standar agar sinar fokus ke aspal dan tidak menyilaukan
          pengendara dari arah berlawanan.
        </p>
      </div>
    </div>
  );
}
