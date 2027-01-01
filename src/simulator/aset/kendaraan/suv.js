// ASET (V4): SUV warga dengan pelindung hitam di spatbor, rel atap, dan sayap kecil yang menyatu dengan atap.
// Ukuran sekitar 1,90 x 1,78 x 4,6 m, menghadap -z, roda menyentuh y = 0. Pelat putih kosong, tanpa nomor.
import * as THREE from 'three';
import { selubung } from '../orang/orang.js';
import { bodiMobil, knalpot, sirip, spion } from './bagian/bodi.js';
import { lampuWarga } from './bagian/lampu-warga.js';
import { pintuMobil } from './bagian/pintu-sopir.js';

export default function suv(alat, { warna = '#3c7a62', L = alat.acak(4.45, 4.8), W = 1.90, T = alat.acak(1.72, 1.84) } = {}) {
  const { PI, Rakit, bayang, cat, std } = alat;
  const p = L / 2, k = new Rakit(), kabin = { dasar: 1.05, kacaD: [-p * 0.56, -p * 0.27], kacaB: [p * 0.965, p * 0.82], wb: 0.89, wa: 0.74, lengkung: 0.04 };
  const mobil = bodiMobil(k, {
    L, W, T, roda: [-p * 0.62, p * 0.6], R: 0.38, jari: 6, ruasRoda: 16, lis: 'gelap', tebalRoda: 0.25,
    atas: [[-p, 0.9], [-p * 0.92, 0.99], [-p * 0.6, 1.05], [-p * 0.45, 1.07], [p * 0.8, 1.09], [p, 1.06]],
    bawah: [[-p, 0.37], [-p + 0.4, 0.29], [p - 0.4, 0.29], [p, 0.39]],
    busur: [0.17, 0.1], condong: [0.07, 0.02], sudut: [0.13, 0.08, 0.22], pilarB: [-0.18, 0.42],
    kabin,
  }), { bodi, ruang, z, melingkar } = mobil;
  lampuWarga(alat, k, mobil, { depan: [0.62, 0.88], belakang: [0.62, 0.95], pintu: [-p * 0.36, 0.14, p * 0.36], gagang: [-0.02, p * 0.3], kap: z(-p * 0.57) });

  // muka: grille tinggi berbilah tegak, pelindung bawah perak
  const cekung = (t) => Math.abs(2 * t - 1) ** 3;
  k.tambah('krom', bodi.tempel('depan', -0.43, 0.43, (t) => 0.42 + 0.08 * cekung(t), 0.86, 0.006, 8, 2))
    .tambah('grille', bodi.tempel('depan', -0.405, 0.405, (t) => 0.445 + 0.08 * cekung(t), 0.835, 0.012, 8, 2))
    .tambah('krom', bodi.tempel('depan', -0.4, 0.4, 0.66, 0.7, 0.019, 6, 1));
  for (let i = -3; i <= 3; i++) k.tambah('krom', bodi.tempel('depan', i * 0.1 - 0.012, i * 0.1 + 0.012, 0.48 + 0.02 * Math.abs(i) ** 1.2, 0.82, 0.017, 1, 1));
  for (const u of ['depan', 'belakang']) melingkar('gelap', u, 0, 0.27, 0.008); k.tambah('velg', bodi.tempel('depan', -0.5, 0.5, (t) => 0.02 + 0.06 * cekung(t), 0.15, 0.015, 5, 1));

  // buntut: pelindung bawah, garis pintu belakang, pelat putih, wiper, knalpot
  const zKn = bodi.titik('belakang', 0.58, 0.1)[2];
  k.tambah('velg', bodi.tempel('belakang', -0.46, 0.46, 0.03, 0.14, 0.014, 5, 1))
    .tambah('krom', bodi.tempel('belakang', -0.46, 0.46, 0.8, 0.835, 0.01, 6, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.92, 0.92, 0.335, 0.346, 0.003, 8, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.31, 0.31, 0.51, 0.74, 0.006, 2, 1))
    .tambah('putih', bodi.tempel('belakang', -0.285, 0.285, 0.535, 0.715, 0.012, 2, 1))
    .tambah('sarung', ruang.tempel('belakang', -0.1, 0.5, (t) => 0.13 + 0.09 * t, (t) => 0.16 + 0.09 * t, 0.012, 2, 1));
  knalpot(k, 0.58, 0.37, zKn);
  // sayap kecil melanjutkan garis atap, dengan lampu rem ketiga di bawahnya
  const zS = ruang.titik('atas', 0, 0.96)[2], yS = ruang.titik('atas', 0, 0.96)[1] - 0.012;
  k.tambah('cat', selubung([[0.1, 0.56, 0.02, 0.012], [0, 0.6, 0.024, 0.014], [-0.085, 0.58, 0.014, 0.006, -0.016]], 12, { tumpul: 0.45, atas: true, bawah: true }).rotateX(-PI / 2), 0, yS, zS + 0.02)
    .kotak('ekor', 0.36, 0.018, 0.02, 0, yS - 0.035, zS + 0.085);
  sirip(k, 'cat', T - 0.012, p * 0.46);

  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri', diAtap = (Z, naik) => { const [x, y, zz] = ruang.titik('atas', a * 0.84, Z); return new THREE.Vector3(x, y + naik, zz); };
    // rel mengikuti lengkung atap, kedua ujungnya menempel
    const rel = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([diAtap(-0.8, -0.01), diAtap(-0.68, 0.04), diAtap(-0.2, 0.05), diAtap(0.4, 0.05), diAtap(0.72, 0.04), diAtap(0.84, -0.01)]), 10, 0.018, 5, false);
    k.tambah('velg', rel)
      .tambah('gelap', bodi.tempel(s, z(-p * 0.41), z(p * 0.39), 0, 0.15, 0.012, 6, 1))
      .tambah('velg', bodi.tempel(s, z(-p * 0.4), z(p * 0.38), 0.045, 0.075, 0.018, 5, 1))
      .tambah('drl', bodi.tempel('depan', a * 0.7, a * 0.86, 0.11, 0.18, 0.014, 2, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.7, a * 0.9, 0.17, 0.21, 0.013, 2, 1));
    spion(k, a, { x: W / 2 + 0.05, y: 1.15, z: -p * 0.35, xBodi: W / 2 - 0.09, ukuran: [0.115, 0.088, 0.085] });
  }

  const catFisik = new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.25, metalness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.09, dithering: true });
  const g = k.jadi({ ...cat(warna), cat: catFisik, kaca: std('#141d33', 0.07, 0.72) });
  g.add(bayang(W, L));
  g.userData.pintu = pintuMobil(alat, { W, T, pintu: [-p * 0.36, 0.15], y0: 0.42, kursi: [0.38, 0.68, -0.22], kabin });
  return g;
}
