// ASET: warga yang berkumpul di akhir permainan. nomor dipakai untuk membagi warna baju supaya beragam.
// Wajib mengembalikan bagian yang sama dengan orang.js.
import orang, { warnaOrang } from './orang.js';

export default function warga(alat, { nomor = 0 } = {}) {
  const { acak, pilih } = alat, warna = warnaOrang(alat);
  const hasil = orang(alat, { baju: warna.baju[nomor % warna.baju.length], celana: pilih(warna.celana), kulit: pilih(warna.kulit), rambut: pilih(warna.rambut) });
  hasil.g.scale.setScalar(acak(0.95, 1.08)); return hasil;
}
