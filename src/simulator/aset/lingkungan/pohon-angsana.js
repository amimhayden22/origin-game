// ASET: pohon angsana, tajuknya membulat dan lebih tinggi. Tinggi sekitar 7,8 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import * as THREE from 'three';
import { bahanDaun, bahanKayu, rumpunOrganik, teksturDaun } from './bagian/daun.js';

export default function pohonAngsana(alat) {
  const { PI, gabungGeo } = alat;
  const btA = [new THREE.CylinderGeometry(0.18, 0.28, 3.8, 7).translate(0, 1.9, 0)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + 0.2;
    const c = new THREE.CylinderGeometry(0.07, 0.14, 2.2, 6);
    c.translate(0, 1.1, 0); c.rotateZ(0.42); c.rotateY(a); c.translate(0, 3.4, 0);
    btA.push(c);
  }
  const dnA = [
    ...rumpunOrganik(alat, 0, 6.2, 0, 2.0, 1.35, 2.0, 5),
    ...rumpunOrganik(alat, 0.6, 5.0, -0.5, 1.5, 0.95, 1.5, 4),
    ...rumpunOrganik(alat, -0.6, 5.2, 0.5, 1.4, 0.9, 1.4, 4),
  ];

  return { batang: gabungGeo(btA), daun: gabungGeo(dnA), bahanBatang: bahanKayu(alat), bahanDaun: bahanDaun(alat, '#538756', { map: teksturDaun(alat), alphaTest: 0.42, side: THREE.DoubleSide }, 0.044) };
}
