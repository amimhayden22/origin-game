// ASET (V3 · threejs-skills r188): sedan warga dengan cat clearcoat PBR, tangkai spion lengkung TubeGeometry, dan knalpot 3D.
// Ukuran sekitar 1,84 x 1,48 x 4,4 m, menghadap -z, roda menyentuh y = 0. Pelat putih kosong, tanpa nomor.
import * as THREE from 'three';
import { lampuWarga } from './bagian/lampu-warga.js';

export default function sedan(alat, { warna = '#345b96', L = alat.acak(4.2, 4.65), W = 1.84, T = alat.acak(1.42, 1.54) } = {}) {
  const { PI, Rakit, mobilHalus, bayang, cat } = alat;
  const p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, {
    L, W, T, roda: [-p * 0.62, p * 0.60], R: 0.34, jari: 6,
    atas: [[-p, 0.74], [-p * 0.86, 0.86], [-p * 0.6, 0.93], [-p * 0.4, 0.955], [p * 0.4, 0.955], [p * 0.8, 0.98], [p, 0.93]],
    busur: [0.22, 0.14],
    kabin: { dasar: 0.935, kacaD: [-p * 0.52, -p * 0.12], kacaB: [p * 0.80, p * 0.36], wb: 0.86, wa: 0.66 },
  });
  lampuWarga(alat, k, bodi, z);

  // wajah: grille bingkai krom berbilah, intake bawah dengan lis krom tipis, foglamp
  k.tambah('krom', bodi.tempel('depan', -0.45, 0.45, 0.43, 0.68, 0.007, 6, 1))
    .tambah('grille', bodi.tempel('depan', -0.42, 0.42, 0.455, 0.655, 0.013, 6, 1))
    .tambah('krom', bodi.tempel('depan', -0.40, 0.40, 0.545, 0.568, 0.019, 5, 1))
    .tambah('gelap', bodi.tempel('depan', -0.82, 0.82, 0.03, 0.22, 0.006, 8, 1))
    .tambah('krom', bodi.tempel('depan', -0.78, 0.78, 0.025, 0.048, 0.013, 8, 1));

  // buntut: garnish krom bagasi, lip spoiler tipis, diffuser, pelat putih berbingkai, knalpot pipa krom 3D, sirip hiu
  const zKn = bodi.titik('belakang', 0.54, 0.10)[2];
  k.tambah('krom', bodi.tempel('belakang', -0.54, 0.54, 0.69, 0.725, 0.012, 6, 1))
    .tambah('cat', bodi.tempel('atas', -0.76, 0.76, 0.945, 0.992, 0.02, 8, 1))
    .tambah('gelap', bodi.tempel('belakang', -0.85, 0.85, 0, 0.20, 0.008, 8, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.32, 0.32, 0.335, 0.575, 0.010, 2, 1))
    .tambah('putih', bodi.tempel('belakang', -0.29, 0.29, 0.36, 0.55, 0.015, 2, 1))
    .tambah('krom', new THREE.CylinderGeometry(0.038, 0.04, 0.11, 8).rotateX(PI / 2), 0.52, 0.31, zKn - 0.015)
    .tambah('sarung', new THREE.CylinderGeometry(0.029, 0.029, 0.115, 7).rotateX(PI / 2), 0.52, 0.31, zKn - 0.012)
    .kotak('cat', 0.04, 0.065, 0.17, 0, T + 0.018, p * 0.28, -0.24);

  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    const tangkai = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(a * (W / 2 - 0.05), 0.955, -p * 0.29),
      new THREE.Vector3(a * (W / 2 + 0.015), 0.98, -p * 0.30),
      new THREE.Vector3(a * (W / 2 + 0.055), 1.015, -p * 0.305),
    ]), 5, 0.016, 5, false);
    k.tambah('drl', bodi.tempel('depan', a * 0.58, a * 0.76, 0.085, 0.14, 0.013, 2, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.58, a * 0.80, 0.22, 0.25, 0.012, 3, 1))
      .tambah('gelap', bodi.tempel(s, z(-p * 0.48), z(p * 0.46), 0.05, 0.095, 0.007, 8, 1))
      .tambah('krom', bodi.tempel(s, z(-p * 0.46), z(p * 0.48), 0.94, 0.968, 0.007, 8, 1))
      .tambah('gelap', tangkai)
      .tambah('cat', new THREE.SphereGeometry(1, 8, 6).scale(0.11, 0.07, 0.085), a * (W / 2 + 0.06), 1.025, -p * 0.305);
  }

  // threejs-materials r188: cat metalik clearcoat fisik (tanpa transmission agar tetap 1 pass render)
  const catFisik = new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.20, metalness: 0.40, clearcoat: 0.92, clearcoatRoughness: 0.09, dithering: true });
  const g = k.jadi({ ...cat(warna), cat: catFisik });
  g.add(bayang(W, L));
  return g;
}
