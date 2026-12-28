// ASET: sedan warga. Panjang dan tingginya sedikit diacak supaya tidak seragam.
// Ukuran sekitar 1,84 x 1,48 x 4,4 m, menghadap -z, roda menyentuh y = 0. Pelat putih kosong, tanpa nomor.
import * as THREE from 'three';
import { lampuWarga } from './bagian/lampu-warga.js';

export default function sedan(alat, { warna = '#345b96', L = alat.acak(4.2, 4.65), W = 1.84, T = alat.acak(1.42, 1.54) } = {}) {
  const { Rakit, mobilHalus, bayang, cat } = alat;
  const p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, { L, W, T, roda: [-p * 0.62, p * 0.60], R: 0.34, jari: 6, atas: [[-p, 0.74], [-p * 0.86, 0.86], [-p * 0.6, 0.93], [-p * 0.4, 0.955], [p * 0.4, 0.955], [p * 0.8, 0.98], [p, 0.93]], busur: [0.22, 0.14], kabin: { dasar: 0.935, kacaD: [-p * 0.52, -p * 0.12], kacaB: [p * 0.80, p * 0.36], wb: 0.86, wa: 0.66 } });
  lampuWarga(alat, k, bodi, z); k.tambah('grille', bodi.tempel('depan', -0.44, 0.44, 0.46, 0.66, 0.008, 6, 1)).tambah('gelap', bodi.tempel('depan', -0.8, 0.8, 0.03, 0.22, 0.006, 8, 1)).tambah('gelap', bodi.tempel('belakang', -0.84, 0.84, 0, 0.2, 0.008, 8, 1)).tambah('putih', bodi.tempel('belakang', -0.29, 0.29, 0.36, 0.56, 0.014, 2, 1));
  for (const a of [-1, 1]) k.tambah('cat', new THREE.SphereGeometry(1, 8, 6).scale(0.11, 0.07, 0.085), a * (W / 2 + 0.05), 1.02, -p * 0.30);
  const g = k.jadi(cat(warna)); g.add(bayang(W, L)); return g;
}
