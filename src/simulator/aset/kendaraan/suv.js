// ASET: SUV warga. Panjang dan tingginya sedikit diacak supaya tidak seragam.
// Ukuran sekitar 1,90 x 1,78 x 4,6 m, menghadap -z, roda menyentuh y = 0. Pelat putih kosong, tanpa nomor.
import * as THREE from 'three';
import { lampuWarga } from './bagian/lampu-warga.js';

export default function suv(alat, { warna = '#3c7a62', L = alat.acak(4.45, 4.8), W = 1.90, T = alat.acak(1.72, 1.84) } = {}) {
  const { Rakit, mobilHalus, bayang, cat } = alat;
  const p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, { L, W, T, roda: [-p * 0.61, p * 0.59], R: 0.38, jari: 5, atas: [[-p, 0.90], [-p * 0.86, 1.02], [-p * 0.55, 1.07], [p * 0.8, 1.08], [p, 1.06]], bawah: [[-p, 0.38], [-p + 0.4, 0.30], [p - 0.4, 0.30], [p, 0.40]], busur: [0.18, 0.10], condong: [0.08, 0.02], pilarB: [-0.18, 0.42], kabin: { dasar: 1.05, kacaD: [-p * 0.58, -p * 0.28], kacaB: [p * 0.985, p * 0.84], wb: 0.88, wa: 0.72, lengkung: 0.04 } });
  lampuWarga(alat, k, bodi, z, { bd: 0.68, bb: 0.80 }); k.tambah('grille', bodi.tempel('depan', -0.46, 0.46, 0.44, 0.74, 0.008, 6, 1)).tambah('krom', bodi.tempel('depan', -0.46, 0.46, 0.58, 0.61, 0.016, 6, 1)).tambah('gelap', bodi.tempel('depan', -0.84, 0.84, 0, 0.22, 0.006, 8, 1)).tambah('gelap', bodi.tempel('belakang', -0.88, 0.88, 0, 0.24, 0.008, 8, 1)).tambah('putih', bodi.tempel('belakang', -0.29, 0.29, 0.42, 0.62, 0.014, 2, 1));
  for (const a of [-1, 1]) { k.tambah('cat', new THREE.SphereGeometry(1, 8, 6).scale(0.12, 0.085, 0.09), a * (W / 2 + 0.05), 1.18, -p * 0.36).kotak('krom', 0.03, 0.03, L * 0.30, a * W * 0.31, T + 0.005, 0.25); }
  const g = k.jadi(cat(warna)); g.add(bayang(W, L)); return g;
}
