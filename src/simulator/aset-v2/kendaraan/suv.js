// ASET: SUV warga. Panjang dan tingginya sedikit diacak supaya tidak seragam.
// Ukuran sekitar 1,90 x 1,78 x 4,6 m, menghadap -z, roda menyentuh y = 0. Pelat putih kosong, tanpa nomor.
import * as THREE from 'three';
import { lampuWarga } from './bagian/lampu-warga.js';

export default function suv(alat, { warna = '#3c7a62', L = alat.acak(4.45, 4.8), W = 1.90, T = alat.acak(1.72, 1.84) } = {}) {
  const { Rakit, mobilHalus, bayang, cat } = alat;
  const p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, {
    L, W, T, roda: [-p * 0.61, p * 0.59], R: 0.38, jari: 5,
    atas: [[-p, 0.90], [-p * 0.86, 1.02], [-p * 0.55, 1.07], [p * 0.8, 1.08], [p, 1.06]],
    bawah: [[-p, 0.38], [-p + 0.4, 0.30], [p - 0.4, 0.30], [p, 0.40]],
    busur: [0.18, 0.10], condong: [0.08, 0.02], pilarB: [-0.18, 0.42],
    kabin: { dasar: 1.05, kacaD: [-p * 0.58, -p * 0.28], kacaB: [p * 0.985, p * 0.84], wb: 0.88, wa: 0.72, lengkung: 0.04 },
  });
  lampuWarga(alat, k, bodi, z, { bd: 0.68, bb: 0.80 });
  // wajah: grille tegas dua bilah krom + skid plate perak + foglamp
  k.tambah('krom', bodi.tempel('depan', -0.48, 0.48, 0.42, 0.76, 0.007, 6, 1))
    .tambah('grille', bodi.tempel('depan', -0.45, 0.45, 0.445, 0.735, 0.013, 6, 1))
    .tambah('krom', bodi.tempel('depan', -0.44, 0.44, 0.54, 0.57, 0.019, 5, 1))
    .tambah('krom', bodi.tempel('depan', -0.44, 0.44, 0.63, 0.66, 0.019, 5, 1))
    .tambah('gelap', bodi.tempel('depan', -0.86, 0.86, 0, 0.23, 0.006, 8, 1))
    .tambah('velg', bodi.tempel('depan', -0.54, 0.54, 0.02, 0.13, 0.015, 5, 1));
  // buntut: skid plate belakang, garnish krom, pelat putih berbingkai, spoiler atap + lampu rem ketiga, wiper kaca belakang
  k.tambah('gelap', bodi.tempel('belakang', -0.90, 0.90, 0, 0.25, 0.008, 8, 1))
    .tambah('velg', bodi.tempel('belakang', -0.56, 0.56, 0.03, 0.15, 0.016, 5, 1))
    .tambah('krom', bodi.tempel('belakang', -0.52, 0.52, 0.65, 0.685, 0.013, 6, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.32, 0.32, 0.395, 0.635, 0.010, 2, 1))
    .tambah('putih', bodi.tempel('belakang', -0.29, 0.29, 0.42, 0.61, 0.015, 2, 1))
    .kotak('cat', W * 0.68, 0.065, 0.20, 0, T - 0.025, p * 0.88, -0.08) // spoiler atap
    .kotak('ekor', 0.44, 0.028, 0.03, 0, T - 0.035, p * 0.98) // lampu rem ketiga
    .kotak('gelap', 0.36, 0.022, 0.02, 0.12, 1.15, p * 0.945, 0, 0, 0.08) // wiper belakang
    .kotak('cat', 0.042, 0.065, 0.17, 0, T + 0.016, p * 0.52, -0.24);
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    k.tambah('gelap', bodi.tempel(s, z(-p * 0.46), z(p * 0.44), 0.02, 0.12, 0.010, 8, 1)) // cladding samping tangguh
      .tambah('drl', bodi.tempel('depan', a * 0.60, a * 0.78, 0.09, 0.16, 0.013, 2, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.62, a * 0.84, 0.17, 0.21, 0.014, 3, 1))
      .tambah('cat', new THREE.SphereGeometry(1, 8, 6).scale(0.12, 0.085, 0.09), a * (W / 2 + 0.055), 1.18, -p * 0.36)
      .kotak('gelap', 0.11, 0.028, 0.06, a * (W / 2 - 0.03), 1.12, -p * 0.35)
      // roof rail dengan kaki penyangga
      .kotak('krom', 0.034, 0.032, L * 0.38, a * W * 0.31, T + 0.022, 0.22)
      .kotak('gelap', 0.04, 0.032, 0.08, a * W * 0.31, T - 0.002, 0.22 - L * 0.16)
      .kotak('gelap', 0.04, 0.032, 0.08, a * W * 0.31, T - 0.002, 0.22 + L * 0.16);
  }
  const g = k.jadi(cat(warna)); g.add(bayang(W, L)); return g;
}
