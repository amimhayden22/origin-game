// ASET: angkot. Ukuran sekitar 1,75 x 1,95 x 4,2 m, menghadap -z, roda menyentuh y = 0.
import { lampuWarga } from './bagian/lampu-warga.js';

export default function angkot(alat, { warna = '#2f9e6b' } = {}) {
  const { Rakit, mobilHalus, bayang, cat } = alat;
  const L = 4.2, W = 1.75, T = 1.95, p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, { L, W, T, roda: [-1.3, 1.3], R: 0.31, jari: 6, atas: [[-p, 0.90], [-p * 0.92, 0.98], [-p * 0.8, 1.04], [p, 1.08]], bawah: [[-p, 0.34], [-p + 0.3, 0.28], [p, 0.32]], busur: [0.13, 0.05], condong: [0.10, 0.0], sudut: [0.12, 0.08, 0.2], pilarB: [-0.42, 0.12, 0.62], kabin: { dasar: 1.05, kacaD: [-p * 0.94, -p * 0.62], kacaB: [p * 0.99, p * 0.965], wb: 0.95, wa: 0.84, lengkung: 0.03 } });
  lampuWarga(alat, k, bodi, z, { bd: 0.60, bb: 0.80 }); k.tambah('grille', bodi.tempel('depan', -0.42, 0.42, 0.50, 0.66, 0.008, 6, 1)).tambah('gelap', bodi.tempel('depan', -0.88, 0.88, 0, 0.2, 0.01, 8, 1)).tambah('gelap', bodi.tempel('belakang', -0.92, 0.92, 0, 0.2, 0.01, 8, 1)).tambah('putih', bodi.tempel('belakang', -0.26, 0.26, 0.34, 0.52, 0.012, 2, 1));
  for (const a of [-1, 1]) k.tambah('putih', bodi.tempel(a > 0 ? 'kanan' : 'kiri', -0.93, 0.95, 0.70, 0.84, 0.006, 14, 1)).kotak('gelap', 0.13, 0.15, 0.08, a * (W / 2 + 0.08), 1.32, -p * 0.72);
  const g = k.jadi(cat(warna)); g.add(bayang(W, 4.2)); return g;
}
