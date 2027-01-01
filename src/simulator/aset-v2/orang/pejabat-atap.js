// ASET: pejabat yang muncul dari atap mobil untuk dada. Lengkap sampai kaki agar utuh di pratinjau maupun saat naik-turun atap.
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
  const kulit = warnaOrang(alat).kulit[0];
  const jas = std('#1a223d', 0.56), kerahJas = std('#13192f', 0.52), celana = std('#151c33', 0.68);
  const putih = std('#f5f7fc', 0.68), dasi = std('#c93242', 0.55), emas = std('#f2c85b', 0.26, 0.86);
  const sabuk = std('#14161e', 0.45, 0.28), sepatu = std('#101218', 0.26, 0.18), sol = std('#242630', 0.72);
  const peci = std('#0b0d15', 0.92), peciGaris = std('#171a26', 0.85), rambut = std('#17181f', 0.94);
  const putihMata = std('#f2f4f8', 0.4), mulut = std('#8c3d36', 0.78);
  const M = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
  const sendi = (induk, x, y, z, ...bentuk) => { const q = new THREE.Group(), isi = new THREE.Group(); q.position.set(x, y, z); isi.add(...bentuk); padatkan(isi); q.add(isi); induk.add(q); return q; };

  const g = new THREE.Group();
  // bagian bawah tubuh menempel di g (pinggul, dua kaki bercelana jas berlipat rapi, dan sepatu pantofel)
  // sehingga saat badan memutar atau membungkuk di pinggang, kakinya tetap menjejak alami
  sendi(
    g, 0, 0, 0,
    M(new THREE.CylinderGeometry(0.152, 0.160, 0.16, 16).scale(1.08, 1, 0.66), celana, 0, -0.08, 0),
    M(new THREE.SphereGeometry(0.148, 14, 10).scale(1.06, 0.72, 0.68), celana, 0, -0.02, 0), // sambungan pinggang mulus saat badan membungkuk
    ...[-1, 1].flatMap((a) => [
      // paha & betis celana jas yang meruncing rapi + manset ujung celana
      M(new THREE.CylinderGeometry(0.072, 0.064, 0.34, 12), celana, a * 0.086, -0.28, 0),
      M(new THREE.CylinderGeometry(0.063, 0.054, 0.30, 12), celana, a * 0.088, -0.55, 0),
      M(new THREE.CylinderGeometry(0.056, 0.057, 0.032, 12), celana, a * 0.088, -0.685, 0),
      // sepatu pantofel hitam mengkilap lengkap dengan sol & hak tipis
      M(new THREE.CapsuleGeometry(0.044, 0.12, 4, 8).rotateX(PI / 2).scale(1.02, 0.82, 1), sepatu, a * 0.088, -0.725, -0.045),
      M(new THREE.BoxGeometry(0.092, 0.018, 0.195), sol, a * 0.088, -0.752, -0.044),
      M(new THREE.BoxGeometry(0.086, 0.024, 0.06), sol, a * 0.088, -0.755, 0.025),
    ]),
  );

  // tubuh atas berputar di pinggang (y = 0): ekor jas menutup pinggul, kemeja, kerah V, dasi, pin, kancing, sabuk
  const profil = [[0.162, -0.14], [0.156, -0.04], [0.152, 0.02], [0.172, 0.16], [0.188, 0.32], [0.182, 0.41], [0.136, 0.475], [0.07, 0.515], [0, 0.52]].map(([a, b]) => new THREE.Vector2(a, b));
  const badan = sendi(
    g, 0, 0, 0,
    M(new THREE.LatheGeometry(profil, 20).scale(1.08, 1, 0.66), jas),
    M(new THREE.CylinderGeometry(0.158, 0.158, 0.032, 16).scale(1.09, 1, 0.68), sabuk, 0, 0.015, 0),
    M(new THREE.BoxGeometry(0.048, 0.034, 0.022), emas, 0, 0.015, -0.108), // gesper emas
    ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.074, 12, 10), jas, a * 0.186, 0.41, 0)),
    // kerah kemeja putih, leher, kerah V jas berpotongan rapi, dasi simpul + penjepit emas, saputangan, pin, kancing
    M(new THREE.CylinderGeometry(0.065, 0.075, 0.052, 14), putih, 0, 0.525, 0),
    M(new THREE.CylinderGeometry(0.052, 0.056, 0.10, 12), kulit, 0, 0.565, 0),
    M(new THREE.BoxGeometry(0.11, 0.21, 0.022), putih, 0, 0.375, -0.115, 0.05),
    M(new THREE.BoxGeometry(0.052, 0.24, 0.024), kerahJas, -0.068, 0.37, -0.118, 0.04, 0, -0.24),
    M(new THREE.BoxGeometry(0.052, 0.24, 0.024), kerahJas, 0.068, 0.37, -0.118, 0.04, 0, 0.24),
    M(new THREE.BoxGeometry(0.044, 0.038, 0.024), dasi, 0, 0.47, -0.125, 0.04),
    M(new THREE.BoxGeometry(0.042, 0.24, 0.02), dasi, 0, 0.335, -0.126, 0.03),
    M(new THREE.BoxGeometry(0.048, 0.011, 0.024), emas, 0, 0.355, -0.129, 0.03),
    M(new THREE.BoxGeometry(0.038, 0.028, 0.012), emas, 0.095, 0.37, -0.118), // pin lencana emas fiktif
    M(new THREE.BoxGeometry(0.056, 0.018, 0.014), putih, -0.102, 0.355, -0.116), // saputangan saku
    M(new THREE.SphereGeometry(0.012, 8, 6), emas, 0, 0.19, -0.118), // kancing jas
    M(new THREE.SphereGeometry(0.012, 8, 6), emas, 0, 0.11, -0.112),
  );

  // kepala ramah berdetail: alis, mata bertitik putih, hidung, senyum ramah, telinga, rambut samping, dan peci beludru
  const kepala = sendi(
    badan, 0, 0.6, 0,
    M(new THREE.SphereGeometry(0.115, 18, 14).scale(0.94, 1.12, 1), kulit, 0, 0.1, 0),
    ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.026, 8, 6).scale(0.6, 1.2, 1), kulit, a * 0.11, 0.09, 0.008)),
    M(new THREE.SphereGeometry(0.119, 16, 10, 0, PI, PI * 0.28, PI * 0.38).scale(0.95, 1.08, 1), rambut, 0, 0.105, 0.003),
    M(new THREE.SphereGeometry(0.02, 8, 6).scale(0.8, 1, 1.25), kulit, 0, 0.088, -0.118),
    ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.0145, 8, 6).scale(1.1, 0.9, 0.6), putihMata, a * 0.04, 0.115, -0.101)),
    ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.010, 8, 6), peci, a * 0.04, 0.115, -0.106)),
    ...[-1, 1].map((a) => M(new THREE.BoxGeometry(0.032, 0.009, 0.012), rambut, a * 0.041, 0.141, -0.104, 0, 0, -a * 0.08)),
    M(new THREE.BoxGeometry(0.048, 0.009, 0.01), mulut, 0, 0.045, -0.108),
    M(new THREE.BoxGeometry(0.018, 0.008, 0.01), mulut, -0.028, 0.050, -0.105, 0, 0, -0.35),
    M(new THREE.BoxGeometry(0.018, 0.008, 0.01), mulut, 0.028, 0.050, -0.105, 0, 0, 0.35),
    // peci hitam halus dengan alur lipatan atas
    M(new THREE.CylinderGeometry(0.106, 0.116, 0.108, 24).scale(1, 1, 1.12), peci, 0, 0.212, 0),
    M(new THREE.CylinderGeometry(0.106, 0.106, 0.014, 24).scale(0.99, 1, 1.11), peciGaris, 0, 0.162, 0),
    M(new THREE.BoxGeometry(0.022, 0.009, 0.19), peciGaris, 0, 0.267, 0),
  );

  // lengan berdetail dengan manset kemeja putih, kancing manset emas, dan 5 jari luwes
  const lengan = [-1, 1].map((a) => {
    const bahu = sendi(badan, a * 0.2, 0.405, 0, M(new THREE.CapsuleGeometry(0.051, 0.19, 5, 12).translate(0, -0.13, 0), jas));
    const siku = sendi(
      bahu, 0, -0.265, 0,
      M(new THREE.CapsuleGeometry(0.044, 0.15, 5, 12).translate(0, -0.1, 0), jas),
      M(new THREE.CylinderGeometry(0.04, 0.042, 0.034, 12), putih, 0, -0.215, 0),
      M(new THREE.SphereGeometry(0.008, 6, 5), emas, a * 0.042, -0.215, 0.005), // kancing manset emas
    );
    const telapak = sendi(
      siku, 0, -0.235, 0,
      M(new THREE.CapsuleGeometry(0.04, 0.032, 4, 10).scale(1, 1, 0.5), kulit, 0, -0.045, 0),
      ...[-1.5, -0.5, 0.5, 1.5].map((k) => M(new THREE.CapsuleGeometry(0.0105, 0.056, 3, 6).rotateZ(k * 0.09), kulit, k * 0.021, -0.115 + Math.abs(k) * 0.005, 0)),
      M(new THREE.CapsuleGeometry(0.012, 0.036, 3, 6).rotateZ(-a * 0.8), kulit, -a * 0.052, -0.055, 0),
    );
    telapak.scale.setScalar(1.25);
    return { bahu, siku, telapak };
  });
  g.scale.setScalar(1.25);

  // belepotan di peci dan bahu, lengkap dengan lelehan cair dan kuning telur mengkilap
  const noda = std('#ffffff', 0.28), kuning = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 8).scale(1, 0.7, 1), std('#ffc23a', 0.22));
  const nodaPeci = new THREE.Mesh(mergeGeometries([
    new THREE.SphereGeometry(0.104, 14, 8).scale(1, 0.34, 1).translate(0.018, 0.276, 0),
    ...[0.2, 1.1, 2.1, 3.0, 4.0, 5.1, 5.8].map((a, i) => new THREE.CapsuleGeometry(0.018, 0.055 + (i % 3) * 0.032, 3, 6).translate(Math.sin(a) * 0.118, 0.244 - (i % 3) * 0.016, Math.cos(a) * 0.118)),
  ]), noda);
  const nodaBahu = new THREE.Mesh(mergeGeometries([
    new THREE.SphereGeometry(0.088, 12, 8).scale(1, 0.42, 0.92),
    new THREE.CapsuleGeometry(0.016, 0.06, 3, 6).translate(0.04, -0.03, -0.05),
    new THREE.CapsuleGeometry(0.014, 0.045, 3, 6).translate(-0.04, -0.02, -0.055),
  ]), noda);
  kuning.position.set(0.03, 0.318, 0.01); nodaBahu.position.set(0, 0.465, 0.02);
  kepala.add(nodaPeci, kuning); badan.add(nodaBahu);
  const sandalNoda = sandal(alat); sandalNoda.position.set(0, 0.31, 0); sandalNoda.rotation.y = 0.7; kepala.add(sandalNoda);
  const belepotan = (jenis, sisi = 1) => {
    const cair = !!jenis && jenis !== 'sandal'; nodaPeci.visible = nodaBahu.visible = cair; kuning.visible = jenis === 'telur'; sandalNoda.visible = jenis === 'sandal';
    if (cair) { noda.color.set(WARNA_BARANG[jenis]); nodaBahu.position.x = sisi * 0.15; }
  };
  belepotan('');
  return { g, badan, kepala, lengan, belepotan };
}
