// ASET: pohon trembesi, tajuknya lebar seperti payung. Tinggi sekitar 6,5 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import * as THREE from 'three';
import { bahanDaun, bahanKayu, rumpunOrganik, teksturDaun } from './bagian/daun.js';

export default function pohonTrembesi(alat) {
  const { PI, gabungGeo } = alat;
  // banir akar lebar di y = 0, batang utama kokoh sedikit berlekuk, cabang primer melebar & cabang sekunder
  const btT = [
    new THREE.CylinderGeometry(0.32, 0.54, 0.85, 7).translate(0, 0.425, 0),
    new THREE.CylinderGeometry(0.25, 0.34, 2.55, 7).translate(0, 2.05, 0),
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.35;
    const primer = new THREE.CylinderGeometry(0.10, 0.19, 2.55, 6);
    primer.translate(0, 1.275, 0); primer.rotateZ(0.68 + (i % 2) * 0.08); primer.rotateY(a); primer.translate(0, 2.95, 0);
    btT.push(primer);
    // cabang sekunder menjulur ke sisi luar tajuk payung
    const sek = new THREE.CylinderGeometry(0.055, 0.10, 1.55, 5);
    sek.translate(0, 0.775, 0); sek.rotateZ(0.95); sek.rotateY(a + 0.32);
    sek.translate(Math.cos(a) * 1.15, 4.35, -Math.sin(a) * 1.15);
    btT.push(sek);
  }
  // tajuk payung berlapis khas trembesi peneduh jalan raya
  const dnT = [
    ...rumpunOrganik(alat, 0, 5.45, 0, 2.85, 0.92, 2.85, 6),
    ...rumpunOrganik(alat, 1.15, 4.85, 0.75, 1.65, 0.68, 1.65, 4),
    ...rumpunOrganik(alat, -1.15, 4.90, -0.70, 1.65, 0.68, 1.65, 4),
    ...rumpunOrganik(alat, -0.65, 4.75, 1.15, 1.45, 0.62, 1.45, 3),
  ];

  return {
    batang: gabungGeo(btT),
    daun: gabungGeo(dnT),
    bahanBatang: bahanKayu(alat),
    bahanDaun: bahanDaun(alat, '#4a7f50', { map: teksturDaun(alat), alphaTest: 0.42, side: THREE.DoubleSide }, 0.038),
  };
}
