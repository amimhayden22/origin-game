// ASET: pejabat yang turun dari mobil di akhir permainan. Jas gelap, dasi merah, peci hitam.
// Tinggi sekitar 1,95 m, menghadap -z. Wajib mengembalikan bagian yang sama dengan orang.js.
import * as THREE from 'three';
import orang, { warnaOrang } from './orang.js';

export default function pejabat(alat) {
  const { std } = alat, jas = std('#1d2540', 0.6);
  const hasil = orang(alat, { baju: jas, celana: jas, kulit: warnaOrang(alat).kulit[0], tambahan: (b, M) => b.add(
  M(new THREE.BoxGeometry(0.13, 0.36, 0.02), std('#f4f6fb', 0.7), 0, 1.2, -0.101), M(new THREE.BoxGeometry(0.05, 0.3, 0.02), std('#c93645', 0.6), 0, 1.19, -0.113),
  M(new THREE.CylinderGeometry(0.118, 0.124, 0.12, 18), std('#0c0e16', 0.9), 0, 1.665, 0), M(new THREE.BoxGeometry(0.04, 0.03, 0.01), std('#ffd45e', 0.3, 0.8), 0.1, 1.27, -0.104)) });
  hasil.g.scale.setScalar(1.12); return hasil;
}
