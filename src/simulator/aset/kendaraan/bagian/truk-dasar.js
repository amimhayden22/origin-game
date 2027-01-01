// Kabin, sasis, roda, dan lampu yang dipakai semua truk (V4). Depan = -z, `k` adalah Rakit dari alat.js.
import * as THREE from 'three';
import { cangkang } from '../../../bodi-mobil.js';
import { selubung } from '../../orang/orang.js';
import { rodaMobil, spion } from './bodi.js';
import { pintuSopir } from './pintu-sopir.js';

// Tempat bak di atas sasis: tengah dan panjangnya (z), tinggi lantainya, dan batas tinggi muatan.
// Balon protes warga muncul di y = 3 m, jadi muatan paling tinggi 2,7 m.
export const BAK = { z: 0.98, panjang: 4.78, bawah: 0.88, puncak: 2.7 };

const { PI } = Math;
export const pipaTruk = (titik, r, ruas = 10, sisi = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(...q))), ruas, r, sisi, false);

// lis = bahan garis di pintu
export function dasarTruk(k, { lis = 'putih' } = {}) {
  const KX = 1.04, KB = 0.62, KT = 2.42, KD = -3.36, KE = -1.62, RS = 0.53; // kabin: setengah lebar, bawah, atas, depan, belakang, lengkung spatbor
  const kabin = cangkang({
    uk: [2.08, 1.8, 1.74], r: [0.2, 0.17, 0.2], sudut: 2, nx: 3, ny: 2, nz: 3, xs: [-0.87, 0.87], ys: [0.5, 0.88], zs: [-0.74, 0.52, ...Array.from({ length: 8 }, (_, i) => 1 - (2 * (-2.5 + RS * 1.001 * Math.cos((i / 7) * PI) - KE)) / (KD - KE))],
    peta: (X, Y, Z) => {
      const naik = Math.max(0, Y - 0.46) / 0.54, depan = (1 - Z) / 2; // kaca depan rebah, sisi atas menyempit sedikit
      const z = KE + (KD - KE) * depan + depan * (0.42 * naik ** 1.25 + 0.1 * Math.abs(X) ** 2.4), d = z + 2.5; let y = KB + (KT - KB) * Y + 0.05 * (1 - X * X) * Y;
      if (Math.abs(X) > 0.5 && Math.abs(d) < RS) y = Math.max(y, 0.45 + Math.sqrt(RS * RS - d * d));
      return [X * KX * (1 - 0.1 * naik ** 1.4) * (1 - 0.03 * depan * depan), y, z];
    },
    bahan: (s, X, Y, Z) => (s === 'depan' && Math.abs(X) < 0.87 && Y > 0.5 && Y < 0.88) || (/kanan|kiri/.test(s) && Y > 0.5 && Y < 0.88 && Z > -0.74 && Z < 0.52) ? 'kaca' : 'cat',
  });
  for (const n in kabin.geo) k.tambah(n, kabin.geo[n]);
  const D = (a0, a1, b0, b1, lepas, na = 4, nb = 1) => kabin.tempel('depan', a0, a1, b0, b1, lepas, na, nb);
  // muka: panel hitam bergaris, lambang, lampu, bumper, dan wiper
  const cekung = (t) => Math.abs(2 * t - 1) ** 3, [, yL, zL] = kabin.titik('depan', 0, 0.4);
  k.tambah('grille', D(-0.62, 0.62, (t) => 0.23 + 0.03 * cekung(t), 0.46, 0.008, 6)).tambah('krom', new THREE.CylinderGeometry(0.07, 0.075, 0.03, 12).rotateX(PI / 2), 0, yL, zL - 0.02);
  for (const b of [0.27, 0.32, 0.37]) k.tambah('krom', D(-0.58, 0.58, b - 0.008, b + 0.008, 0.016, 5));
  k.tambah('gelap', D(-0.87, 0.87, 0.475, 0.5, 0.02, 6)).tambah('sarung', D(-0.7, 0.02, (t) => 0.525 + 0.06 * t, (t) => 0.537 + 0.06 * t, 0.014, 2)).tambah('sarung', D(0.06, 0.78, (t) => 0.525 + 0.06 * t, (t) => 0.537 + 0.06 * t, 0.014, 2));
  k.kotak('sarung', 1.5, 0.5, 1.04, 0, 0.72, -2.5); // sekat ruang roda depan
  // deretan lampu di atas kaca: lima lampu bundar di satu rel, dan lampu penanda jingga di kedua ujungnya
  const yLampu = KT - 0.075, zLampu = kabin.titik('depan', 0, 0.94)[2] - 0.05;
  k.kotak('gelap', 1.5, 0.045, 0.05, 0, yLampu - 0.055, zLampu + 0.03);
  for (let i = -2; i <= 2; i++) k.tambah('krom', new THREE.CylinderGeometry(0.066, 0.052, 0.07, 9, 1, true).rotateX(-PI / 2), i * 0.31, yLampu, zLampu).tambah('depan', new THREE.CircleGeometry(0.058, 9).rotateY(PI), i * 0.31, yLampu, zLampu - 0.03);
  for (const a of [-1, 1]) k.tambah('sein', D(a * 0.82, a * 0.93, 0.925, 0.955, 0.012, 1));
  k.tambah('gelap', selubung([[1.1, 0.06, 0.1, 0.05], [1.04, 0.11, 0.13, 0.11], [-1.04, 0.11, 0.13, 0.11], [-1.1, 0.06, 0.1, 0.05]], 8, { tumpul: 0.6, atas: true, bawah: true }).rotateZ(PI / 2), 0, 0.6, KD + 0.06).kotak('putih', 0.42, 0.13, 0.02, 0, 0.6, KD - 0.075);

  // sasis, tangki, aki, ban serep, dan knalpot
  k.kotak('gelap', 0.9, 0.2, 6.2, 0, 0.66, 0.1)
    .tambah('velg', new THREE.CylinderGeometry(0.23, 0.23, 1.0, 12).rotateX(PI / 2), -0.88, 0.56, -0.1).kotak('gelap', 0.48, 0.5, 0.05, -0.88, 0.58, -0.38).kotak('gelap', 0.48, 0.5, 0.05, -0.88, 0.58, 0.2)
    .kotak('sarung', 0.36, 0.34, 0.66, 0.92, 0.6, -0.4).kotak('velg', 0.02, 0.24, 0.5, 1.105, 0.6, -0.4);
  k.tambah('krom', pipaTruk([[0.7, 0.72, -1.53], [0.98, 0.8, -1.53], [1.02, 1.3, -1.53], [1.02, 2.42, -1.53], [1.02, 2.6, -1.44]], 0.042, 9));


  // belakang: palang pengaman merah-putih, pelat kosong, dan engsel
  k.kotak('gelap', 2.2, 0.11, 0.08, 0, 0.62, 3.38).kotak('pelatKuning', 0.4, 0.14, 0.02, 0, 0.78, 3.41);
  for (let i = 0; i < 6; i++) k.kotak(i % 2 ? 'merahRef' : 'putih', 0.3, 0.075, 0.012, -0.9 + i * 0.36, 0.62, 3.424);

  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri', S = (...q) => kabin.tempel(s, ...q);
    k.tambah('sarung', D(a * 0.66, a * 0.98, 0.215, 0.375, 0.008, 4)).tambah('depan', D(a * 0.7, a * 0.86, 0.24, 0.35, 0.015, 2)).tambah('sein', D(a * 0.885, a * 0.965, 0.24, 0.35, 0.015, 2)).tambah('drl', D(a * 0.7, a * 0.96, 0.356, 0.368, 0.016, 3))
      .tambah('sarung', S(-0.78, -0.772, 0.08, 0.9, 0.006, 1, 5)).tambah('sarung', S(0.6, 0.608, 0.08, 0.9, 0.006, 1, 5)).tambah('sarung', S(0.3, 0.5, 0.42, 0.455, 0.006, 2)).tambah('krom', S(0.29, 0.51, 0.437, 0.457, 0.022, 2))
      .tambah(lis, S(-0.96, 0.9, 0.31, 0.345, 0.007, 5)).kotak('gelap', 0.3, 0.05, 0.34, a * 0.92, 0.5, -2.02)
      .kotak('gelap', 0.34, 0.2, 0.05, a * 0.88, 0.8, 3.37).tambah('ekor', new THREE.PlaneGeometry(0.14, 0.13), a * 0.95, 0.8, 3.398).tambah('sein', new THREE.PlaneGeometry(0.08, 0.13), a * 0.83, 0.8, 3.398).tambah('drl', new THREE.PlaneGeometry(0.07, 0.13), a * 0.745, 0.8, 3.398)
      .kotak('sarung', 0.5, 0.36, 0.025, a * 0.86, 0.36, 3.14).kotak('gelap', 0.52, 0.03, 1.9, a * 0.86, BAK.bawah - 0.1, 2.15)
      .tambah('gelap', pipaTruk([[a * 0.94, 2.16, -2.94], [a * 1.14, 2.14, -3.06], [a * 1.14, 1.72, -3.06], [a * 0.98, 1.7, -2.98]], 0.013, 6, 5));
    spion(k, a, { x: 1.14, y: 1.93, z: -3.05, xBodi: 1.12, ukuran: [0.085, 0.17, 0.045], bahan: 'gelap' });
    // bibir spatbor depan
    k.tambah('gelap', new THREE.TorusGeometry(RS + 0.012, 0.026, 4, 11, PI).rotateY(PI / 2), a * 1.035, 0.45, -2.5);
    for (const zr of [-2.5, 1.68, 2.62]) rodaMobil(k, 0.45, zr < 0 ? 0.28 : 0.44, a * (zr < 0 ? 0.93 : 0.87), zr, { gaya: 'truk', ruas: 12 });
  }
  return kabin;
}

// Bahan bersama; cat kabin berlapis bening, jadi satu mesh sendiri
export const bahanTruk = ({ cat, std }, warna) => ({
  ...cat(warna), cat: new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.28, metalness: 0.2, clearcoat: 0.82, clearcoatRoughness: 0.14, dithering: true }),
  kaca: std('#141d33', 0.07, 0.72), merahRef: std('#d63642', 0.42, 0.12), pelatKuning: std('#f0b828', 0.38, 0.1),
});

// Pintu kabin sisi sopir: lantainya tinggi, jadi sopirnya turun lewat pijakan di bawah pintu
export const pintuTruk = (alat) => pintuSopir(alat, { W: 2.08, z0: -3.14, z1: -1.96, y0: 1.0, y1: 2.2, dasar: 1.52, miring: [[1.52, -3.1], [2.2, -2.82]], samping: [[0.96, 0.98], [1.0, 1.5], [0.91, 2.21]], kursi: [0.46, 1.42, -2.3], injak: 0.52 });
