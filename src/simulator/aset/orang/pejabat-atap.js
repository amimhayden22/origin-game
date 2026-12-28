// ASET: pejabat yang muncul dari atap mobil untuk dada. Setengah badan, dengan sendi supaya geraknya luwes.
// Titik nol di pinggang, menghadap -z, tinggi dari pinggang ke ujung peci sekitar 1,1 m.
// Wajib dikembalikan:
//   g        Group utama
//   badan    Group, titik putar di pinggang
//   kepala   Group di dalam badan, titik putar di leher
//   lengan   [kiri, kanan], masing-masing { bahu, siku, telapak }: Group bersarang, titik putar di sendinya, menggantung ke bawah (-y)
//   belepotan(jenis, sisi)   menampilkan bekas timpukan. jenis = 'telur', 'tomat', 'sandal', 'air', atau '' untuk bersih; sisi = -1 atau 1
import * as THREE from 'three';
import { WARNA_BARANG } from '../barang/warna.js';
import sandal from '../barang/sandal.js';
import { warnaOrang } from './orang.js';

export default function pejabatAtap(alat) {
  const { PI, mergeGeometries, padatkan, std } = alat;
  const kulit = warnaOrang(alat).kulit[0], jas = std('#1d2540', 0.6), putih = std('#f4f6fb', 0.7), peci = std('#0c0e16', 0.9), M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const sendi = (induk, x, y, z, ...bentuk) => { const q = new THREE.Group(), isi = new THREE.Group(); q.position.set(x, y, z); isi.add(...bentuk); padatkan(isi); q.add(isi); induk.add(q); return q; };
  const g = new THREE.Group(), profil = [[0.15, -0.02], [0.152, 0.02], [0.17, 0.16], [0.186, 0.32], [0.18, 0.41], [0.135, 0.475], [0.07, 0.515], [0, 0.52]].map(([a, b]) => new THREE.Vector2(a, b));
  const badan = sendi(g, 0, 0, 0, M(new THREE.LatheGeometry(profil, 20).scale(1.08, 1, 0.66), jas), M(new THREE.CylinderGeometry(0.152, 0.158, 0.46, 20).scale(1.08, 1, 0.66), std('#141b33', 0.8), 0, -0.24, 0), ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.072, 12, 10), jas, a * 0.185, 0.41, 0)),
    M(new THREE.CylinderGeometry(0.064, 0.074, 0.05, 14), putih, 0, 0.525, 0), M(new THREE.CylinderGeometry(0.052, 0.056, 0.1, 12), kulit, 0, 0.565, 0),
    M(new THREE.BoxGeometry(0.11, 0.2, 0.02).rotateX(0.05), putih, 0, 0.37, -0.115), M(new THREE.BoxGeometry(0.042, 0.24, 0.02).rotateX(0.03), std('#c93645', 0.6), 0, 0.33, -0.125), M(new THREE.BoxGeometry(0.04, 0.03, 0.01), std('#ffd45e', 0.3, 0.8), 0.09, 0.36, -0.115));
  const kepala = sendi(badan, 0, 0.6, 0, M(new THREE.SphereGeometry(0.115, 18, 14).scale(0.94, 1.12, 1), kulit, 0, 0.1, 0), ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.026, 8, 6).scale(0.6, 1.2, 1), kulit, a * 0.11, 0.09, 0.008)),
    M(new THREE.SphereGeometry(0.119, 16, 10, 0, PI, PI * 0.28, PI * 0.36).scale(0.95, 1.08, 1), std('#17181f', 0.95), 0, 0.105, 0.003), M(new THREE.SphereGeometry(0.02, 8, 6).scale(0.8, 1, 1.2), kulit, 0, 0.09, -0.118), ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.0105, 8, 6), peci, a * 0.04, 0.115, -0.101)), M(new THREE.BoxGeometry(0.05, 0.009, 0.01), std('#8a3b34', 0.8), 0, 0.045, -0.108),
    M(new THREE.CylinderGeometry(0.108, 0.116, 0.105, 24).scale(1, 1, 1.1), peci, 0, 0.21, 0));
  const lengan = [-1, 1].map((a) => {
    const bahu = sendi(badan, a * 0.2, 0.405, 0, M(new THREE.CapsuleGeometry(0.05, 0.19, 5, 12).translate(0, -0.13, 0), jas)), siku = sendi(bahu, 0, -0.265, 0, M(new THREE.CapsuleGeometry(0.044, 0.15, 5, 12).translate(0, -0.1, 0), jas), M(new THREE.CylinderGeometry(0.04, 0.042, 0.03, 12), putih, 0, -0.215, 0));
    const telapak = sendi(siku, 0, -0.235, 0, M(new THREE.CapsuleGeometry(0.04, 0.03, 4, 10).scale(1, 1, 0.5), kulit, 0, -0.045, 0), ...[-1.5, -0.5, 0.5, 1.5].map((k) => M(new THREE.CapsuleGeometry(0.0105, 0.055, 3, 6).rotateZ(k * 0.09), kulit, k * 0.021, -0.115 + Math.abs(k) * 0.005, 0)), M(new THREE.CapsuleGeometry(0.012, 0.035, 3, 6).rotateZ(-a * 0.8), kulit, -a * 0.052, -0.055, 0));
    telapak.scale.setScalar(1.25); return { bahu, siku, telapak };
  });
  g.scale.setScalar(1.25);

  // belepotan di peci dan bahu, lengkap dengan lelehannya
  const noda = std('#ffffff', 0.35), kuning = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8).scale(1, 0.7, 1), std('#ffc23a', 0.3)), nodaPeci = new THREE.Mesh(mergeGeometries([new THREE.SphereGeometry(0.1, 14, 8).scale(1, 0.32, 1).translate(0.02, 0.275, 0), ...[0.3, 1.3, 2.4, 3.3, 4.4, 5.5].map((a, i) => new THREE.CapsuleGeometry(0.018, 0.05 + (i % 3) * 0.03, 3, 6).translate(Math.sin(a) * 0.118, 0.245 - (i % 3) * 0.014, Math.cos(a) * 0.118))]), noda), nodaBahu = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8).scale(1, 0.4, 0.9), noda);
  kuning.position.set(0.03, 0.315, 0.01); nodaBahu.position.set(0, 0.465, 0.02); kepala.add(nodaPeci, kuning); badan.add(nodaBahu); const sandalNoda = sandal(alat); sandalNoda.position.set(0, 0.31, 0); sandalNoda.rotation.y = 0.7; kepala.add(sandalNoda);
  const belepotan = (jenis, sisi = 1) => {
    const cair = !!jenis && jenis !== 'sandal'; nodaPeci.visible = nodaBahu.visible = cair; kuning.visible = jenis === 'telur'; sandalNoda.visible = jenis === 'sandal';
    if (cair) { noda.color.set(WARNA_BARANG[jenis]); nodaBahu.position.x = sisi * 0.15; }
  };
  belepotan('');
  return { g, badan, kepala, lengan, belepotan };
}
