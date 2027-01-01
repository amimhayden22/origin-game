// ASET (V3 · threejs-skills r188): angkot dengan cat clearcoat, rak atap pipa melengkung TubeGeometry, dan braket spion lengkung.
// Ukuran sekitar 1,75 x 1,95 x 4,2 m, menghadap -z, roda menyentuh y = 0.
import * as THREE from 'three';
import { lampuWarga } from './bagian/lampu-warga.js';

export default function angkot(alat, { warna = '#2f9e6b' } = {}) {
  const { Rakit, mobilHalus, bayang, std, cat } = alat;
  const L = 4.2, W = 1.75, T = 1.95, p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, {
    L, W, T, roda: [-1.3, 1.3], R: 0.31, jari: 6,
    atas: [[-p, 0.90], [-p * 0.92, 0.98], [-p * 0.8, 1.04], [p, 1.08]],
    bawah: [[-p, 0.34], [-p + 0.3, 0.28], [p, 0.32]],
    busur: [0.13, 0.05], condong: [0.10, 0.0], sudut: [0.12, 0.08, 0.2], pilarB: [-0.42, 0.12, 0.62],
    kabin: { dasar: 1.05, kacaD: [-p * 0.94, -p * 0.62], kacaB: [p * 0.99, p * 0.965], wb: 0.95, wa: 0.84, lengkung: 0.03 },
  });
  lampuWarga(alat, k, bodi, z, { bd: 0.60, bb: 0.80 });

  // wajah: grille berbilah, bumper pelindung depan, papan trayek stiker kaca atas
  k.tambah('grille', bodi.tempel('depan', -0.44, 0.44, 0.48, 0.67, 0.008, 6, 1))
    .tambah('velg', bodi.tempel('depan', -0.40, 0.40, 0.56, 0.585, 0.015, 4, 1))
    .tambah('gelap', bodi.tempel('depan', -0.90, 0.90, 0, 0.22, 0.012, 8, 1))
    .kotak('putih', 0.92, 0.12, 0.04, 0, T - 0.14, -p * 0.72, -0.35)
    .kotak('gelap', 0.76, 0.055, 0.045, 0, T - 0.14, -p * 0.73, -0.35);

  // buntut: bumper belakang, pelat kuning non-emissive, strip putih belakang, gagang pintu, lampu rem atas
  k.tambah('gelap', bodi.tempel('belakang', -0.92, 0.92, 0, 0.22, 0.012, 8, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.28, 0.28, 0.32, 0.54, 0.010, 2, 1))
    .tambah('kuning', bodi.tempel('belakang', -0.25, 0.25, 0.345, 0.515, 0.015, 2, 1))
    .tambah('putih', bodi.tempel('belakang', -0.92, 0.92, 0.68, 0.76, 0.007, 8, 1))
    .kotak('gelap', 0.20, 0.04, 0.03, 0, 0.96, p + 0.015)
    .kotak('ekor', 0.34, 0.035, 0.03, 0, T - 0.08, p * 0.985);

  // rak barang atap pipa melengkung utuh (CatmullRomCurve3 + TubeGeometry) + 2 palang tengah
  const rw = W * 0.36;
  const bingkaiRak = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-rw, T + 0.042, -0.58),
    new THREE.Vector3(rw, T + 0.042, -0.58),
    new THREE.Vector3(rw, T + 0.042, 0.98),
    new THREE.Vector3(-rw, T + 0.042, 0.98),
  ], true, 'catmullrom', 0.18), 20, 0.016, 6, true);
  k.tambah('gelap', bingkaiRak)
    .kotak('gelap', W * 0.70, 0.022, 0.03, 0, T + 0.038, -0.05)
    .kotak('gelap', W * 0.70, 0.022, 0.03, 0, T + 0.038, 0.48);

  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    // braket spion kotak khas angkot berbentuk U melengkung (TubeGeometry)
    const braketSpion = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(a * (W / 2 - 0.04), 1.44, -p * 0.72),
      new THREE.Vector3(a * (W / 2 + 0.10), 1.43, -p * 0.72),
      new THREE.Vector3(a * (W / 2 + 0.10), 1.25, -p * 0.72),
      new THREE.Vector3(a * (W / 2 - 0.04), 1.26, -p * 0.72),
    ]), 10, 0.012, 5, false);

    k.tambah('putih', bodi.tempel(s, -0.94, 0.95, 0.70, 0.83, 0.006, 12, 1))
      .tambah('kuning', bodi.tempel(s, -0.94, 0.95, 0.64, 0.685, 0.007, 12, 1))
      .tambah('gelap', bodi.tempel(s, z(0.1), z(1.85), 0.54, 0.58, 0.012, 6, 1))
      .kotak('gelap', 0.034, 0.045, 0.05, a * rw, T + 0.01, -0.45)
      .kotak('gelap', 0.034, 0.045, 0.05, a * rw, T + 0.01, 0.85)
      .tambah('gelap', braketSpion)
      .kotak('gelap', 0.095, 0.155, 0.05, a * (W / 2 + 0.10), 1.34, -p * 0.72)
      .kotak('sarung', 0.22, 0.22, 0.025, a * (W / 2 - 0.14), 0.24, 1.66);
  }

  const catFisik = new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.26, metalness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.12, dithering: true });
  const g = k.jadi({ ...cat(warna), cat: catFisik, kuning: std('#f0b828', 0.36, 0.12) });
  g.add(bayang(W, 4.2));
  return g;
}
