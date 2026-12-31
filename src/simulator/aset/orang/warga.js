// ASET: warga yang berkumpul di akhir permainan. nomor dipakai untuk membagi baju dan gayanya supaya beragam.
// Wajib mengembalikan bagian yang sama dengan orang.js.
import orang, { warnaOrang } from './orang.js';

const GAYA = ['pendek', 'hijab', 'topi', 'pendek', 'peci', 'hijab', 'panjang', 'pendek', 'hijab', 'pendek', 'panjang'];
// ciri satu warga: gaya rambut, warna, dan panjang lengannya. Dipakai juga oleh pejalan-kaki.js.
export function ciriWarga(alat, nomor = 0) {
  const { pilih } = alat, W = warnaOrang(alat), gaya = GAYA[nomor % GAYA.length], putri = gaya === 'hijab' || gaya === 'panjang';
  return { baju: W.baju[nomor % W.baju.length], celana: pilih(W.celana), kulit: W.kulit[nomor % W.kulit.length], rambut: pilih(W.rambut), gaya, kain: gaya === 'hijab' ? W.hijab[nomor % W.hijab.length] : W.topi[nomor % W.topi.length], lengan: gaya === 'hijab' || gaya === 'peci' || nomor % 5 === 3 ? 'panjang' : 'pendek', kerah: nomor % 5 === 3 || gaya === 'peci', sepatu: pilih(W.sepatu), ramping: putri ? 0.9 : 1 };
}

export default function warga(alat, { nomor = 0 } = {}) {
  const hasil = orang(alat, { ...ciriWarga(alat, nomor), kerumunan: true }); hasil.g.scale.setScalar(alat.acak(0.95, 1.06)); return hasil;
}
