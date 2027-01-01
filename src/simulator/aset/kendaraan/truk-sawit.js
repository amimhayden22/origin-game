// ASET (V4): truk kuning pengangkut buah sawit, bak bajanya bertulang dan muatannya menggunung.
// Ukuran sekitar 2,3 x 2,7 x 6,8 m, menghadap -z, roda menyentuh y = 0. Tanpa merek dan nomor pelat.
import * as THREE from 'three';
import { selubung } from '../orang/orang.js';
import { acakTetap } from '../lingkungan/bagian/daun.js';
import { BAK, bahanTruk, dasarTruk, pintuTruk, pipaTruk } from './bagian/truk-dasar.js';

const KUNING = '#ecc021';

export default function trukSawit(alat) {
  const { Rakit, bayang, std, sekali, tekstur, gabungGeo } = alat, { z: BZ, panjang: BP, bawah: B0, puncak } = BAK;
  const k = new Rakit(), kabin = dasarTruk(k, { lis: 'hijau' }), acak = acakTetap(33);
  // stiker hijau di atas kaca depan, rak atap dengan jeriken
  k.tambah('hijau', kabin.tempel('depan', -0.84, 0.84, 0.8, 0.868, 0.012, 6, 1));
  for (const a of [-1, 1]) k.tambah('baja', pipaTruk([[a * 0.78, 2.44, -2.6], [a * 0.78, 2.55, -2.56], [a * 0.78, 2.55, -1.85], [a * 0.78, 2.44, -1.8]], 0.016, 5, 4)).tambah('hijau', kabin.tempel(a > 0 ? 'kanan' : 'kiri', -0.3, 0.9, (t) => 0.12 + 0.1 * t, (t) => 0.2 + 0.1 * t, 0.007, 4, 1));
  for (const z of [-2.5, -2.2, -1.9]) k.kotak('baja', 1.56, 0.02, 0.03, 0, 2.55, z);
  k.tambah('jeriken', selubung([[0.07, 0.1, 0.07, 0.07], [0.055, 0.17, 0.1, 0.1], [-0.06, 0.17, 0.1, 0.1], [-0.07, 0.15, 0.09, 0.09]], 7, { tumpul: 0.5, atas: true, bawah: true }), 0.3, 2.625, -2.2);

  // bak baja: dinding, tulang tegak, bingkai atas dan bawah, dan papan depan yang lebih tinggi
  const T = 2.06, h = T - B0, zD = BZ - BP / 2, zB = BZ + BP / 2;
  k.kotak('baja', 2.16, h - 0.04, BP - 0.06, 0, B0 + h / 2, BZ).kotak('bajaGelap', 2.26, 0.1, BP, 0, B0 + 0.02, BZ).kotak('baja', 2.28, 0.09, BP + 0.02, 0, T - 0.02, BZ).kotak('baja', 2.2, 0.34, 0.07, 0, T + 0.14, zD + 0.04).kotak('baja', 2.24, 0.05, 0.1, 0, T + 0.32, zD + 0.04);
  for (let i = 0; i < 9; i++) for (const a of [-1, 1]) k.kotak('baja', 0.05, h - 0.1, i % 8 ? 0.07 : 0.12, a * 1.1, B0 + h / 2, zD + 0.06 + (i * (BP - 0.12)) / 8);
  for (const a of [-1, 1]) k.kotak('baja', 0.03, 0.05, BP - 0.1, a * 1.1, B0 + h * 0.52, BZ);
  // pintu belakang: tulang, engsel, dan strip pemantul
  for (const x of [-1.02, -0.52, 0, 0.52, 1.02]) k.kotak('baja', 0.07, h - 0.1, 0.05, x, B0 + h / 2, zB - 0.02);
  k.kotak('baja', 2.1, 0.06, 0.045, 0, B0 + h * 0.55, zB - 0.02); for (let i = 0; i < 6; i++) k.tambah(i % 2 ? 'merahRef' : 'putih', new THREE.PlaneGeometry(0.32, 0.05), -0.85 + i * 0.34, B0 + 0.03, zB + 0.024);

  // muatan: gundukan gelap di bawah, lalu tandan sawit yang bertumpuk. Gambarnya berisi 8 tandan (4 x 2 kotak).
  const LX = 1.05, LZ = BP / 2 - 0.08, gunung = (u, v) => T - 0.02 + (puncak - 0.24 - T) * (1 - Math.abs(u) ** 2.6) ** 0.7 * (1 - Math.abs(v) ** 6) ** 0.7; // u, v = -1..1 dari tengah bak
  const kotak = (n, u, v) => [((n % 4) + 0.5 + u * 0.5) / 4, 1 - (Math.floor(n / 4) + 0.5 + v * 0.5) / 2];
  const alas = new THREE.PlaneGeometry(LX * 2, LZ * 2, 2, 5).rotateX(-Math.PI / 2), q = alas.attributes.position, muatan = [];
  for (let n = 0; n < q.count; n++) { q.setY(n, gunung(q.getX(n) / LX, q.getZ(n) / LZ) - 0.06); }
  k.tambah('celah', alas, 0, 0, BZ);
  // satu tandan = bola tanpa sisi bawah, dibungkus gambar buahnya
  const SEGI = 7, tandan = (n) => {
    const p = [0, 0.86, 0], uv = [...kotak(n, 0, 0)], sisi = [];
    for (const [sudut, r] of [[0.8, 0.4], [1.75, 0.8]]) for (let m = 0; m < SEGI; m++) { const a = (m / SEGI) * Math.PI * 2; p.push(Math.sin(a) * Math.sin(sudut) * 1.04, Math.cos(sudut) * 0.86, -Math.cos(a) * Math.sin(sudut) * 1.04); uv.push(...kotak(n, Math.sin(a) * r, -Math.cos(a) * r)); }
    for (let m = 0; m < SEGI; m++) { const l = (m + 1) % SEGI; sisi.push(0, 1 + l, 1 + m, 1 + m, 1 + l, 1 + SEGI + m, 1 + l, 1 + SEGI + l, 1 + SEGI + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(sisi); g.computeVertexNormals(); return g;
  };
  let urut = 0; const PILIH = [0, 3, 5, 1, 4, 7, 2, 0, 6, 5, 3, 4]; const taruh = (x, z, y, r) => muatan.push(tandan(PILIH[urut++ % PILIH.length]).scale(r, r, r).rotateY(acak() * 6.3).rotateX((acak() - 0.5) * 0.7 + (z / LZ) * 0.35).rotateZ((acak() - 0.5) * 0.7 - (x / LX) * 0.4).translate(x, y, z));
  const BARIS = 8; for (let i = 0; i < BARIS; i++) for (let m = 0; m < 4; m++) { // lapis bawah berselang-seling
    const u = ((m + (i % 2 ? 0.72 : 0.28)) / 4) * 2 - 1, v = ((i + 0.5) / BARIS) * 2 - 1; taruh(u * 0.86 * LX, v * 0.95 * LZ, gunung(u * 0.86, v * 0.95) - 0.03, 0.285 + acak() * 0.035);
  }
  for (let i = 0; i < 5; i++) { const v = ((i + 0.5) / 5) * 2 - 1, u = (i % 2) * 0.4 - 0.2; taruh(u * LX, v * 0.82 * LZ, Math.min(puncak - 0.22, gunung(u, v * 0.82) + 0.12), 0.25 + acak() * 0.02); } // beberapa di puncak
  const buah = gabungGeo(muatan).translate(0, 0, BZ);

  const bahan = { ...bahanTruk(alat, KUNING), baja: std('#e4b81f', 0.5, 0.12), bajaGelap: std('#8f7a1c', 0.65, 0.15), hijau: std('#3f9a4a', 0.5), jeriken: std('#f0d95a', 0.5), celah: std('#24100b', 0.95) };
  const kulit = sekali('buahSawitV4', () => new THREE.MeshStandardMaterial({ color: '#c9bcb4', map: tekstur('buahSawit', true, 1, 1), bumpMap: tekstur('buahSawit', false, 1, 1), bumpScale: 0.35, roughness: 0.6, metalness: 0, dithering: true }));
  const g = k.jadi(bahan); g.add(new THREE.Mesh(buah, kulit), bayang(2.25, 6.85));
  g.userData.pintu = pintuTruk(alat);
  return g;
}
