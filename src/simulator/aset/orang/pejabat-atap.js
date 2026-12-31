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
import { dadaJas, kepalaOrang, warnaOrang } from './orang.js';

export default function pejabatAtap(alat) {
  const { PI, mergeGeometries, padatkan, std } = alat;
  const kulit = warnaOrang(alat).kulit[0], jas = std('#1c2440', 0.62), putih = std('#f4f6fb', 0.7), M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const sendi = (induk, x, y, z, ...bentuk) => { const q = new THREE.Group(), isi = new THREE.Group(); q.position.set(x, y, z); isi.add(...bentuk); padatkan(isi); q.add(isi); induk.add(q); return q; };
  const g = new THREE.Group(), profil = [[0.15, -0.02], [0.152, 0.02], [0.17, 0.16], [0.186, 0.32], [0.18, 0.41], [0.135, 0.475], [0.07, 0.515], [0, 0.52]].map(([a, b]) => new THREE.Vector2(a, b));
  const badan = sendi(g, 0, 0, 0, M(new THREE.LatheGeometry(profil, 20).scale(1.08, 1, 0.66), jas), M(new THREE.CylinderGeometry(0.152, 0.158, 0.46, 20).scale(1.08, 1, 0.66), std('#141b33', 0.8), 0, -0.24, 0), ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.072, 12, 10), jas, a * 0.185, 0.41, 0)),
    M(new THREE.TorusGeometry(0.062, 0.013, 6, 16).rotateX(PI / 2 - 0.15), putih, 0, 0.527, 0), M(new THREE.CylinderGeometry(0.052, 0.058, 0.12, 12), kulit, 0, 0.56, 0), ...dadaJas(alat, { jas, jejari: (y) => { let i = 0; const q = y + 0.51; while (i < profil.length - 2 && q > profil[i + 1].y) i++; const a = profil[i], b = profil[i + 1]; return a.x + (b.x - a.x) * Math.min(1, Math.max(0, (q - a.y) / (b.y - a.y))); }, pipih: 0.66, sx: 1.08 }).map((m) => { m.position.y += 0.51; return m; }));
  const kepala = sendi(badan, 0, 0.6, 0, ...kepalaOrang(alat, { kulit, rambut: warnaOrang(alat).rambut[0], gaya: 'peci' }).map((m) => { m.position.y += 0.105; return m; }));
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
