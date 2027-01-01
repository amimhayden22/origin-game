// ASET (V4): sedan warga dengan spatbor menggembung, lampu membungkus sudut, dan velg palang.
// Ukuran sekitar 1,84 x 1,48 x 4,4 m, menghadap -z, roda menyentuh y = 0. Pelat putih kosong, tanpa nomor.
import * as THREE from 'three';
import { bodiMobil, knalpot, sirip, spion } from './bagian/bodi.js';
import { lampuWarga } from './bagian/lampu-warga.js';
import { pintuMobil } from './bagian/pintu-sopir.js';

export default function sedan(alat, { warna = '#345b96', L = alat.acak(4.2, 4.65), W = 1.84, T = alat.acak(1.42, 1.54) } = {}) {
  const { PI, Rakit, bayang, cat, std } = alat;
  const p = L / 2, k = new Rakit(), kabin = { dasar: 0.93, kacaD: [-p * 0.52, -p * 0.12], kacaB: [p * 0.80, p * 0.36], wb: 0.87, wa: 0.67 };
  const mobil = bodiMobil(k, {
    L, W, T, roda: [-p * 0.63, p * 0.61], R: 0.335, jari: 5,
    atas: [[-p, 0.735], [-p * 0.9, 0.82], [-p * 0.62, 0.9], [-p * 0.42, 0.935], [p * 0.4, 0.95], [p * 0.78, 0.985], [p * 0.93, 0.98], [p, 0.93]],
    bawah: [[-p, 0.27], [-p + 0.4, 0.21], [p - 0.4, 0.22], [p, 0.3]], busur: [0.24, 0.16],
    kabin,
  }), { bodi, z } = mobil;
  lampuWarga(alat, k, mobil, { depan: [0.56, 0.86], belakang: [0.6, 0.88], pintu: [-p * 0.37, 0.12, p * 0.4], gagang: [-0.04, p * 0.33], kap: z(-p * 0.53) });

  // muka: grille segi enam berbingkai krom, lambang bulat, lubang udara bawah, dan lampu kabut
  const cekung = (t) => Math.abs(2 * t - 1) ** 3, [, yL, zL] = bodi.titik('depan', 0, 0.62);
  k.tambah('krom', bodi.tempel('depan', -0.43, 0.43, (t) => 0.4 + 0.12 * cekung(t), (t) => 0.8 - 0.06 * cekung(t), 0.006, 8, 2))
    .tambah('grille', bodi.tempel('depan', -0.405, 0.405, (t) => 0.425 + 0.12 * cekung(t), (t) => 0.775 - 0.06 * cekung(t), 0.012, 8, 2));
  for (const b of [0.51, 0.6, 0.69]) k.tambah('krom', bodi.tempel('depan', -0.37, 0.37, b - 0.009, b + 0.009, 0.018, 6, 1));
  k.tambah('krom', new THREE.CylinderGeometry(0.046, 0.05, 0.026, 12).rotateX(PI / 2), 0, yL, zL - 0.022)
    .tambah('gelap', bodi.tempel('depan', -0.58, 0.58, (t) => 0.06 + 0.05 * cekung(t), (t) => 0.27 - 0.03 * cekung(t), 0.006, 6, 1))
    .tambah('sarung', bodi.tempel('depan', -0.95, 0.95, 0, 0.045, 0.012, 8, 1));

  // buntut: lis krom, garis bagasi, pelat putih kosong, bumper bawah gelap, knalpot
  const zKn = bodi.titik('belakang', 0.55, 0.1)[2];
  k.tambah('krom', bodi.tempel('belakang', -0.46, 0.46, 0.795, 0.825, 0.01, 6, 1))
    .tambah('sarung', bodi.tempel('atas', -0.86, 0.86, z(p * 0.815), z(p * 0.822), 0.003, 6, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.96, 0.96, 0.392, 0.404, 0.003, 8, 1))
    .tambah('gelap', bodi.tempel('belakang', -0.88, 0.88, 0, 0.18, 0.007, 8, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.31, 0.31, 0.47, 0.71, 0.006, 2, 1))
    .tambah('putih', bodi.tempel('belakang', -0.285, 0.285, 0.495, 0.685, 0.012, 2, 1));
  knalpot(k, 0.55, 0.3, zKn); sirip(k, 'cat', T - 0.012, p * 0.3);

  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    k.tambah('gelap', bodi.tempel('depan', a * 0.68, a * 0.92, 0.08, (t) => 0.27 - 0.06 * t, 0.006, 3, 1))
      .tambah('drl', bodi.tempel('depan', a * 0.72, a * 0.84, 0.125, 0.195, 0.012, 2, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.7, a * 0.9, 0.225, 0.265, 0.01, 2, 1))
      .tambah('gelap', bodi.tempel(s, z(-p * 0.43), z(p * 0.41), 0.0, 0.09, 0.012, 6, 1));
    spion(k, a, { x: W / 2 + 0.045, y: 1.0, z: -p * 0.32, xBodi: W / 2 - 0.09 });
  }

  // cat metalik berlapis bening, tetap satu kali gambar
  const catFisik = new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.24, metalness: 0.38, clearcoat: 0.92, clearcoatRoughness: 0.08, dithering: true });
  const g = k.jadi({ ...cat(warna), cat: catFisik, kaca: std('#141d33', 0.07, 0.72) });
  g.add(bayang(W, L));
  g.userData.pintu = pintuMobil(alat, { W, T, pintu: [-p * 0.37, 0.13], y0: 0.34, kursi: [0.37, 0.5, -0.24], kabin });
  return g;
}
