// ASET (V4): angkot dengan papan trayek di atas kaca depan, pintu geser, rak atap, dan strip kuning-putih.
// Ukuran sekitar 1,75 x 1,95 x 4,2 m, menghadap -z, roda menyentuh y = 0. Nama trayeknya fiktif.
import * as THREE from 'three';
import { bodiMobil, spion } from './bagian/bodi.js';
import { lampuWarga } from './bagian/lampu-warga.js';
import { pintuMobil } from './bagian/pintu-sopir.js';

export default function angkot(alat, { warna = '#2f9e6b' } = {}) {
  const { PI, Rakit, bayang, bidang, sekali, pilih, std, cat } = alat;
  const L = 4.2, W = 1.75, T = 1.9, p = L / 2, k = new Rakit(), kabin = { dasar: 1.05, kacaD: [-p * 0.95, -p * 0.66], kacaB: [p * 0.985, p * 0.95], wb: 0.955, wa: 0.86, lengkung: 0.03 };
  const mobil = bodiMobil(k, {
    L, W, T, roda: [-1.36, 1.24], R: 0.31, jari: 5, tebalRoda: 0.2, ruasRoda: 16,
    atas: [[-p, 0.9], [-p * 0.94, 0.985], [-p * 0.82, 1.04], [p, 1.08]], bawah: [[-p, 0.34], [-p + 0.3, 0.27], [p - 0.3, 0.27], [p, 0.32]],
    busur: [0.12, 0.05], condong: [0.08, 0], sudut: [0.11, 0.06, 0.17], pilarB: [-0.42, 0.12, 0.62], mahkota: 0.02,
    kabin,
  }), { bodi, ruang, z, melingkar } = mobil;
  lampuWarga(alat, k, mobil, { depan: [0.55, 0.82], belakang: [0.5, 0.86], pintu: [-0.98, -0.1, 0.84], gagang: [-0.24, 0.02], kap: 0, sisiB: 0.94 });

  // muka: panel grille di antara lampu, lambang, bumper hitam, dan pelat kuning kosong
  const [, yL, zL] = bodi.titik('depan', 0, 0.72);
  k.tambah('grille', bodi.tempel('depan', -0.43, 0.43, 0.57, 0.8, 0.007, 6, 1)).tambah('krom', new THREE.CylinderGeometry(0.045, 0.05, 0.03, 10).rotateX(PI / 2), 0, yL - 0.02, zL - 0.016);
  for (const b of [0.62, 0.75]) k.tambah('velg', bodi.tempel('depan', -0.41, 0.41, b - 0.011, b + 0.011, 0.013, 5, 1));
  for (const u of ['depan', 'belakang']) melingkar('gelap', u, 0, 0.25, 0.014); k.tambah('sarung', bodi.tempel('depan', -0.6, 0.6, 0.31, 0.45, 0.007, 5, 1))
    .tambah('kuning', bodi.tempel('depan', -0.2, 0.2, 0.09, 0.22, 0.03, 2, 1));

  // buntut: pintu belakang, bumper, pelat kuning kosong, strip, dan lampu rem atas
  k.tambah('sarung', bodi.tempel('belakang', -0.86, 0.86, 0.29, 0.3, 0.005, 6, 1))
    .tambah('putih', bodi.tempel('belakang', -0.46, 0.46, 0.7, 0.8, 0.006, 6, 1)).tambah('kuning', bodi.tempel('belakang', -0.46, 0.46, 0.64, 0.68, 0.007, 6, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.27, 0.27, 0.36, 0.58, 0.006, 2, 1)).tambah('kuning', bodi.tempel('belakang', -0.245, 0.245, 0.385, 0.555, 0.012, 2, 1))
    .kotak('gelap', 0.2, 0.035, 0.03, 0, bodi.titik('belakang', 0, 0.9)[1], p + 0.012)
    .tambah('ekor', ruang.tempel('belakang', -0.18, 0.18, 0.93, 0.96, 0.01, 2, 1));

  // rak barang: bingkai pipa dengan tiga palang dan enam kaki
  const rw = W * 0.35, yR = T + 0.055, pipa = (titik, tutup) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(...q)), tutup, 'catmullrom', 0.1), tutup ? 24 : 8, 0.015, 5, tutup);
  k.tambah('gelap', pipa([[-rw, yR, -0.56], [0, yR, -0.6], [rw, yR, -0.56], [rw, yR, 0.2], [rw, yR, 1.0], [0, yR, 1.04], [-rw, yR, 1.0], [-rw, yR, 0.2]], true));
  for (const zr of [-0.18, 0.22, 0.62]) k.kotak('gelap', rw * 2, 0.018, 0.026, 0, yR, zr);

  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    k.tambah('putih', bodi.tempel(s, -0.945, 0.925, 0.67, 0.78, 0.008, 9, 1)).tambah('kuning', bodi.tempel(s, -0.945, 0.925, 0.622, 0.655, 0.014, 11, 1));
    k.tambah('sarung', bodi.tempel(s, z(-0.06), z(1.72), 0.505, 0.535, 0.012, 5, 1)) // rel pintu geser
      .tambah('gelap', bodi.tempel(s, z(-0.98), z(0.86), 0, 0.09, 0.012, 6, 1));
    for (const zr of [-0.45, 0.22, 0.88]) k.kotak('gelap', 0.026, 0.08, 0.04, a * rw, T + 0.012, zr);
    spion(k, a, { x: W / 2 + 0.085, y: 1.24, z: -p * 0.76, xBodi: W / 2 - 0.17, ukuran: [0.062, 0.1, 0.05], bahan: 'gelap' });
  }

  // papan trayek di atas kaca depan
  const trayek = sekali('trayekAngkotV4', () => ['PASAR – KONOHA', 'TERMINAL – ALUN2', 'KAMPUS – PASAR'].map((teks, i) => new THREE.MeshBasicMaterial({
    toneMapped: false, color: '#d8d8d8', map: bidang(512, 80, (x, w, h) => {
      x.fillStyle = '#f6f1df'; x.fillRect(0, 0, w, h); x.fillStyle = '#c93242'; x.fillRect(0, 0, 92, h);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 50px "League Spartan", sans-serif'; x.fillStyle = '#fff6dc'; x.fillText(`0${i + 3}`, 46, h * 0.56);
      x.fillStyle = '#162044'; x.font = '700 40px "League Spartan", sans-serif'; x.fillText(teks, 302, h * 0.56, 390);
    }),
  })));
  // papannya ditempel mengikuti lengkung kaca, jadi tepinya pas di semua sisi
  const PN = 10, geoPapan = ruang.tempel('depan', -0.62, 0.62, 0.775, 0.905, 0.02, PN, 1), papan = new THREE.Mesh(geoPapan, pilih(trayek));
  k.tambah('gelap', ruang.tempel('depan', -0.66, 0.66, 0.755, 0.925, 0.012, PN, 1));
  for (let i = 0; i <= PN; i++) for (const j of [0, 1]) geoPapan.attributes.uv.setXY(i * 2 + j, 1 - i / PN, j);

  const catFisik = new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.28, metalness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12, dithering: true });
  const g = k.jadi({ ...cat(warna), cat: catFisik, kaca: std('#141d33', 0.07, 0.72), kuning: std('#f0b828', 0.36, 0.12) });
  g.add(papan, bayang(W, L));
  g.userData.pintu = pintuMobil(alat, { W, T, pintu: [-0.98, -0.09], y0: 0.38, kursi: [0.38, 0.72, -0.42], kabin });
  return g;
}
