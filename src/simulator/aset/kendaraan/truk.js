// ASET: truk dengan tulisan di bak belakang. Ukuran sekitar 2,3 x 2,7 x 6,8 m, menghadap -z, roda menyentuh y = 0.
import * as THREE from 'three';

export default function truk(alat, { warna = '#d9553f' } = {}) {
  const { pilih, sekali, Rakit, tulisan, bayang, cat } = alat;
  const bakTeks = sekali('bakTruk', () => ['SABAR YA BOS', 'PELAN ASAL SAMPAI', 'JANGAN DISALIP'].map((t) => tulisan(t, 512, 160, '#f0c24b', '#151e3f', '700 44px "League Spartan", sans-serif', '#151e3f')));
  const k = new Rakit();
  k.profil('cat', [[1.7, 0.5], [1.7, 2.3], [1.85, 2.4], [2.9, 2.4], [3.3, 1.5], [3.35, 0.5]], 2.05);
  k.kotak('grille', 1.4, 0.42, 0.08, 0, 1.15, -3.38);
  k.kotak('kaca', 1.8, 0.75, 0.05, 0, 1.95, -3.2, -0.42).kotak('gelap', 1.9, 0.25, 6.4, 0, 0.6, 0.1);
  k.kotak('aspal', 2.25, 1.9, 4.8, 0, 1.75, 0.95);
  for (let i = 0; i < 7; i++) for (const a of [-1, 1]) k.kotak('gelap', 0.05, 1.8, 0.08, a * 1.14, 1.75, -1.2 + i * 0.72);
  k.kotak('gelap', 2.2, 0.16, 0.12, 0, 0.72, 3.38);
  for (const a of [-1, 1]) { k.kotak('ekor', 0.34, 0.16, 0.08, a * 0.9, 0.74, 3.44).kotak('depan', 0.3, 0.2, 0.08, a * 0.75, 0.9, -3.42); for (const z of [-2.5, 1.7, 2.6]) k.roda(0.46, 0.34, a * 0.92, z); }
  const g = k.jadi(cat(warna)); const t = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.61), pilih(bakTeks)); t.position.set(0, 1.55, 3.37); g.add(t, bayang(2.2, 6.8)); return g;
}
