// ASET: papan petunjuk hijau yang melintang di atas jalan. nomor memilih tulisannya.
// Lebar sekitar 16 m, tinggi 12,4 m. Bagian bawah papannya minimal 10 m supaya tidak menutupi pandangan.
import * as THREE from 'three';

export default function papanJalan(alat, { nomor = 0 } = {}) {
  const { UKURAN: { BAHU }, Rakit, sekali, tulisan, B } = alat;
  const papanTeks = sekali('papanJalan', () => ['ADA K 1, MOHON MINGGIR', 'AWAS TOT TOT DI BELAKANG', 'SABAR ITU LURUS TERUS'].map((t) => tulisan(t, 1024, 200, '#17694c', '#ffffff', '700 66px "League Spartan", sans-serif', '#ffffff')));
  const k = new Rakit(), g = new THREE.Group();
  for (const a of [-1, 1]) k.kotak('aspal', 0.32, 12.4, 0.32, a * (BAHU + 0.6), 6.2, 0);
  k.kotak('aspal', BAHU * 2 + 1.5, 0.28, 0.28, 0, 12.1, 0).kotak('aspal', BAHU * 2 + 1.5, 0.2, 0.2, 0, 10.9, 0); g.add(k.jadi(B));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.84), papanTeks[nomor % papanTeks.length]); p.position.set(0, 11.5, 0.2); g.add(p); return g;
}
