// ASET (V4): warga yang berkumpul di akhir permainan. nomor dipakai untuk membagi baju, gaya, dan bawaannya supaya beragam.
// Wajib mengembalikan bagian yang sama dengan orang.js, ditambah berdiri(ya) untuk kerumunan.
import * as THREE from 'three';
import orang, { bentukOrang, warnaOrang } from './orang.js';

const GAYA = ['pendek', 'hijab', 'topi', 'pendek', 'peci', 'hijab', 'panjang', 'pendek', 'hijab', 'pendek', 'panjang'];
// ciri satu warga: penutup kepala, warna, lengan, dan bawaannya. Dipakai juga oleh pejalan-kaki.js.
export function ciriWarga(alat, nomor = 0) {
  const { sekali, pilih } = alat, G = bentukOrang(alat), W = warnaOrang(alat), gaya = GAYA[nomor % GAYA.length], putri = gaya === 'hijab' || gaya === 'panjang', bawa = nomor % 5;
  const datar = sekali('bawaanWarga', () => ({ saku: new THREE.BoxGeometry(0.11, 0.22, 0.02), kacamata: new THREE.BoxGeometry(0.18, 0.036, 0.02) })), tas = pilih(W.tas);
  return {
    gaya, baju: W.baju[nomor % W.baju.length], celana: pilih(W.celana), kulit: W.kulit[nomor % W.kulit.length], rambut: pilih(W.rambut), sepatu: pilih(W.sepatu), ramping: putri ? 0.92 : 1,
    kain: gaya === 'hijab' ? W.hijab[nomor % W.hijab.length] : gaya === 'topi' ? W.topi[nomor % W.topi.length] : undefined,
    lengan: gaya === 'hijab' || gaya === 'peci' || bawa === 3 ? 'panjang' : 'pendek',
    tambahan: bawa === 2 ? (b, M) => b.add(M(G.ransel, tas, 0, 1.15, 0.135), M(G.sakuRansel, W.celana[0], 0, 1.07, 0.185)) : bawa === 3 && gaya !== 'hijab' ? (b, M) => b.add(M(datar.saku, W.baju[4], 0, 1.24, -0.105)) : undefined,
    aksesoris: bawa === 4 ? (k, M) => k.add(M(datar.kacamata, W.headphone, 0, 0.012, -0.11)) : undefined,
  };
}

export default function warga(alat, { nomor = 0, siku = false } = {}) {
  const hasil = orang(alat, { ...ciriWarga(alat, nomor), kerumunan: true, siku }); hasil.g.scale.setScalar(alat.acak(0.95, 1.08)); return hasil;
}
