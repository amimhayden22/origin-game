// ASET: truk boks dengan tulisan di pintu belakang. Ukuran sekitar 2,3 x 2,7 x 6,8 m, menghadap -z, roda menyentuh y = 0.
import * as THREE from 'three';

export default function truk(alat, { warna = '#d9553f' } = {}) {
  const { PI, pilih, sekali, Rakit, tulisan, bayang, cat, std } = alat;
  const bakTeks = sekali('bakTruk', () => ['SABAR YA BOS', 'PELAN ASAL SAMPAI', 'JANGAN DISALIP'].map((t) => tulisan(t, 512, 160, '#e7bb45', '#151e3f', '700 44px "League Spartan", sans-serif', '#151e3f')));
  const k = new Rakit(), bak = sekali('warnaBak', () => ({ bak: std('#d5d8dc', 0.42, 0.25), rusuk: std('#b3b8bf', 0.4, 0.35) }));
  // kabin: hidung tegak dengan kaca depan miring, atap membulat
  k.profil('cat', [[1.62, 0.52], [1.62, 2.18], [1.75, 2.34], [2.5, 2.38], [2.78, 2.24], [3.16, 1.5], [3.3, 1.36], [3.34, 0.62], [3.24, 0.5]], 2.06, 0.1);
  k.bulat('gelap', 1.9, 0.9, 0.03, 0, 1.905, -3.062, 0.014, 0.474).bulat('kaca', 1.8, 0.78, 0.03, 0, 1.915, -3.082, 0.014, 0.474).kotak('gelap', 0.7, 0.012, 0.012, -0.35, 1.64, -3.235, 0.474, 0, 0.35).kotak('gelap', 0.7, 0.012, 0.012, 0.4, 1.64, -3.235, 0.474, 0, 0.35);
  k.bulat('cat', 1.9, 0.3, 0.7, 0, 2.5, -2.02, 0.12).bulat('gelap', 1.5, 0.05, 0.22, 0, 2.33, -2.93, 0.02, 0.3); // spoiler dan pelindung silau
  k.bulat('grille', 1.35, 0.3, 0.06, 0, 1.12, -3.43, 0.02).bulat('gelap', 2.12, 0.28, 0.2, 0, 0.56, -3.4, 0.07); for (const y of [1.04, 1.12, 1.2]) k.kotak('krom', 1.26, 0.018, 0.03, 0, y, -3.47);
  // sasis, tangki, dan boks
  for (const a of [-1, 1]) k.kotak('gelap', 0.12, 0.2, 5, a * 0.42, 0.66, 0.85);
  k.bulat('bak', 2.26, 2.0, 4.92, 0, 1.8, 0.95, 0.06).bulat('rusuk', 2.3, 0.1, 4.96, 0, 0.82, 0.95, 0.03);
  for (let i = 0; i < 8; i++) for (const a of [-1, 1]) k.kotak('rusuk', 0.025, 1.84, 0.1, a * 1.135, 1.8, -1.22 + i * 0.62);
  // pintu belakang: dua daun, engsel, dan batang pengunci
  k.kotak('gelap', 0.016, 1.8, 0.012, 0, 1.82, 3.415); for (const a of [-1, 1]) { k.kotak('krom', 0.022, 1.82, 0.03, a * 0.24, 1.82, 3.43); for (const y of [1.1, 1.82, 2.54]) k.kotak('krom', 0.09, 0.045, 0.03, a * 1.05, y, 3.425); }
  k.bulat('gelap', 2.16, 0.12, 0.12, 0, 0.62, 3.36, 0.04).kotak('putih', 0.44, 0.15, 0.015, 0, 0.5, 3.43);
  for (const a of [-1, 1]) {
    k.bulat('ekor', 0.24, 0.12, 0.05, a * 0.86, 0.68, 3.42, 0.02).bulat('sein', 0.1, 0.12, 0.05, a * 0.66, 0.68, 3.42, 0.02).bulat('depan', 0.32, 0.17, 0.05, a * 0.8, 0.9, -3.455, 0.02).bulat('sein', 0.1, 0.12, 0.05, a * 1.02, 0.9, -3.43, 0.02);
    k.bulat('kaca', 0.03, 0.52, 0.78, a * 1.035, 1.82, -2.25, 0.012).kotak('sarung', 0.012, 1.4, 0.014, a * 1.042, 1.28, -1.82).kotak('sarung', 0.012, 1.25, 0.014, a * 1.042, 1.2, -2.72).bulat('gelap', 0.03, 0.04, 0.16, a * 1.05, 1.4, -1.98, 0.012);
    k.pipa('gelap', [[a * 1.0, 2.1, -2.75], [a * 1.24, 2.12, -2.86], [a * 1.24, 1.85, -2.88]], 0.014, 6, 5).bulat('gelap', 0.17, 0.36, 0.06, a * 1.25, 1.82, -2.89, 0.025);
    k.bulat('gelap', 0.34, 0.08, 0.5, a * 0.9, 0.42, -1.78, 0.03).kotak('gelap', 0.4, 0.34, 0.02, a * 0.9, 0.5, 3.18);
    for (const z of [-2.52, 1.62, 2.58]) { k.roda(0.46, 0.32, a * 0.92, z); k.tambah('gelap', new THREE.CylinderGeometry(0.55, 0.55, 0.42, 14, 1, true, PI * 1.5, PI).rotateZ(PI / 2).rotateX(PI / 2 * 0), a * 0.92, 0.48, z); }
  }
  k.tambah('krom', new THREE.CapsuleGeometry(0.21, 0.62, 4, 12).rotateX(PI / 2), 0.86, 0.6, 0.2);
  const g = k.jadi({ ...cat(warna), ...bak }), t = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.56), pilih(bakTeks)); t.position.set(0, 1.62, 3.448); g.add(t, bayang(2.2, 6.8)); return g;
}
