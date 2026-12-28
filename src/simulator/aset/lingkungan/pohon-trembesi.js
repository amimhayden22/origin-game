// ASET: pohon trembesi, tajuknya lebar seperti payung. Tinggi sekitar 6,5 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import * as THREE from 'three';
import { bahanDaun, bahanKayu, rumpunOrganik, teksturDaun } from './bagian/daun.js';

export default function pohonTrembesi(alat) {
  const { PI, gabungGeo } = alat;
  const btT = [new THREE.CylinderGeometry(0.24, 0.38, 3.2, 7).translate(0, 1.6, 0)];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.4;
    const c = new THREE.CylinderGeometry(0.09, 0.19, 2.5, 6);
    c.translate(0, 1.25, 0); c.rotateZ(0.62); c.rotateY(a); c.translate(0, 2.85, 0);
    btT.push(c);
  }
  const dnT = [
    ...rumpunOrganik(alat, 0, 5.2, 0, 2.7, 1.05, 2.7, 6),
    ...rumpunOrganik(alat, 0.8, 4.7, 0.6, 1.6, 0.75, 1.6, 4),
    ...rumpunOrganik(alat, -0.9, 4.8, -0.5, 1.6, 0.75, 1.6, 4),
  ];

  return { batang: gabungGeo(btT), daun: gabungGeo(dnT), bahanBatang: bahanKayu(alat), bahanDaun: bahanDaun(alat, '#47784f', { map: teksturDaun(alat), alphaTest: 0.42, side: THREE.DoubleSide }, 0.038) };
}
