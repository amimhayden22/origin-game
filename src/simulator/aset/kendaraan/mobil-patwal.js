// ASET: mobil polisi pengawal di belakang K 1.
// Ukuran sekitar 1,92 x 1,65 x 4,92 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData: strobo = daftar lampu sirine { x, y, z, w (lebar), warna, fase (0 atau 1), ukuran (besar pendar) }.
// Lampunya sendiri dibuat dan dikedipkan oleh mesin game.
import * as THREE from 'three';

export default function mobilPatwal(alat) {
  const { gabungGeo, Rakit, mobilHalus, alis, tulisan, bayang, B } = alat;
  const L = 4.92, W = 1.92, T = 1.50, p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, {
    L, W, T, roda: [-1.53, 1.48], R: 0.35, rinci: true, jari: 5, pilarB: [0],
    atas: [[-p, 0.78], [-2.15, 0.88], [-1.5, 0.95], [-0.9, 0.985], [0.4, 0.985], [1.4, 1.02], [2.0, 1.02], [p, 0.97]], busur: [0.22, 0.14], condong: [0.14, 0.04],
    kabin: { dasar: 0.965, kacaD: [-1.08, -0.26], kacaB: [1.82, 0.88], wb: 0.87, wa: 0.67 },
  });
  k.tambah('krom', bodi.tempel('depan', -0.40, 0.40, 0.38, alis(0.74, 0.74, 0.03), 0.008, 12, 2)).tambah('grille', bodi.tempel('depan', -0.38, 0.38, 0.41, alis(0.71, 0.71, 0.03), 0.014, 12, 2)).tambah('gelap', bodi.tempel('depan', -0.82, 0.82, 0.03, 0.24, 0.006, 14, 1));
  for (const b of [0.49, 0.57, 0.65]) k.tambah('velg', bodi.tempel('depan', -0.37, 0.37, b, b + 0.015, 0.022, 10, 1));
  k.tambah('gelap', bodi.tempel('belakang', -0.86, 0.86, 0, 0.2, 0.008, 14, 1)).tambah('gelap', bodi.tempel('atas', -0.86, 0.86, 0.955, 0.985, 0.03, 12, 1));
  k.tambah('sarung', bodi.tempel('belakang', -0.97, 0.97, 0.62, 0.80, 0.006, 24, 2)).tambah('biruPol', bodi.tempel('belakang', -0.98, 0.98, 0.30, 0.56, 0.007, 24, 2)).tambah('kuningPol', bodi.tempel('belakang', -0.98, 0.98, 0.235, 0.29, 0.008, 24, 1));
  // livery: kap mesin biru, sisi biru dengan strip kuning
  k.tambah('biruPol', bodi.tempel('atas', -0.80, 0.80, z(-2.2), z(-1.32), 0.005, 12, 6)).tambah('kuningPol', bodi.tempel('atas', -0.80, 0.80, z(-1.30), z(-1.20), 0.006, 12, 1));
  k.kotak('gelap', 1.30, 0.05, 0.30, 0, T + 0.03, 0.08).kotak('gelap', 0.24, 0.09, 0.22, 0, T + 0.10, 0.08).kotak('gelap', 0.045, 0.07, 0.18, 0, T + 0.02, 0.8, -0.25);
  const zP = bodi.titik('belakang', 0, 0.45)[2], sisiTeks = [];
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    for (const [m0, m1] of [[-0.92, z(-1.53 - 0.58)], [z(-1.53 + 0.44), z(1.48 - 0.44)], [z(1.48 + 0.60), 0.95]]) k.tambah('biruPol', bodi.tempel(s, m0, m1, 0.44, 0.68, 0.006, 14, 2)).tambah('kuningPol', bodi.tempel(s, m0, m1, 0.375, 0.43, 0.007, 14, 1));
    sisiTeks.push(bodi.tempel(s, a > 0 ? z(0.95) : z(-0.75), a > 0 ? z(-0.75) : z(0.95), 0.46, 0.67, 0.012, 8, 1));
    k.tambah('sarung', bodi.tempel('depan', a * 0.46, a * 0.97, alis(0.54, 0.60, -0.02), alis(0.72, 0.80, 0.03), 0.007, 10, 2));
    for (const [x0, x1] of [[0.50, 0.64], [0.68, 0.82]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.585, 0.685, 0.014, 4, 1));
    k.tambah('drl', bodi.tempel('depan', a * 0.47, a * 0.96, alis(0.70, 0.775, 0.028), alis(0.72, 0.80, 0.028), 0.016, 10, 1));
    k.tambah('ekor', bodi.tempel('belakang', a * 0.40, a * 0.95, 0.65, 0.765, 0.013, 10, 1)).tambah('ekor', bodi.tempel(s, z(p - 0.32), 0.955, 0.66, 0.76, 0.012, 4, 1)).tambah('krom', bodi.tempel('belakang', a * 0.52, a * 0.70, 0.05, 0.14, 0.016, 4, 1));
    for (const m of [-0.92, 0.12, 1.08]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0022, z(m) + 0.0022, 0.14, 0.97, 0.009, 1, 8));
    for (const m of [-0.14, 0.86]) k.tambah('gelap', bodi.tempel(s, z(m - 0.1), z(m + 0.1), 0.80, 0.83, 0.02, 3, 1));
    k.tambah('gelap', new THREE.SphereGeometry(1, 14, 10).scale(0.12, 0.075, 0.09), a * (W / 2 + 0.07), 1.06, -0.70).kotak('gelap', 0.14, 0.03, 0.07, a * (W / 2 - 0.05), 1.0, -0.68);
  }
  const g = k.jadi({ ...B, cat: B.putihMewah }), teks = tulisan('PATWAL', 384, 88, '#15368a', '#f5f7fc', '700 62px "League Spartan", sans-serif', '#15368a');
  const t = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.17), teks); t.position.set(0, 0.55, zP + 0.03);
  g.add(t, new THREE.Mesh(gabungGeo(sisiTeks), teks), bayang(W, L));
  g.userData.strobo = [ // dua lampu di atap, dua di grille depan
    { x: -0.42, y: 1.61, z: 0.08, w: 0.56, warna: '#ff2f45', fase: 0, ukuran: 3.6 }, { x: 0.42, y: 1.61, z: 0.08, w: 0.56, warna: '#2f7bff', fase: 1, ukuran: 3.6 },
    { x: -0.26, y: 0.62, z: -2.50, w: 0.18, warna: '#ff2f45', fase: 1, ukuran: 0.42 }, { x: 0.26, y: 0.62, z: -2.50, w: 0.18, warna: '#2f7bff', fase: 0, ukuran: 0.42 },
  ];
  return g;
}
