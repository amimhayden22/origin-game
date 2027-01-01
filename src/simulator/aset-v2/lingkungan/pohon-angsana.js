// ASET: pohon angsana, tajuknya membulat dan lebih tinggi. Tinggi sekitar 7,8 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import * as THREE from 'three';
import { bahanDaun, bahanKayu, rumpunOrganik, teksturDaun } from './bagian/daun.js';

export default function pohonAngsana(alat) {
  const { PI, gabungGeo } = alat;
  // pangkal berakar sedikit melebar + batang ramping jenjang dengan percabangan menanjak
  const btA = [
    new THREE.CylinderGeometry(0.24, 0.39, 0.85, 7).translate(0, 0.425, 0),
    new THREE.CylinderGeometry(0.18, 0.25, 3.15, 7).rotateZ(0.03).translate(0.04, 2.38, 0),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.25;
    const c = new THREE.CylinderGeometry(0.075, 0.14, 2.35, 6);
    c.translate(0, 1.175, 0); c.rotateZ(0.38 + (i % 2) * 0.12); c.rotateY(a); c.translate(0.08, 3.65, 0);
    btA.push(c);
    const r = new THREE.CylinderGeometry(0.045, 0.075, 1.35, 5);
    r.translate(0, 0.675, 0); r.rotateZ(0.66); r.rotateY(a - 0.35);
    r.translate(Math.cos(a) * 0.72, 5.2, -Math.sin(a) * 0.72);
    btA.push(r);
  }
  // tajuk bertingkat membulat khas pohon angsana boulevard
  const dnA = [
    ...rumpunOrganik(alat, 0, 6.45, 0, 2.05, 1.28, 2.05, 6),
    ...rumpunOrganik(alat, 0.75, 5.25, -0.60, 1.48, 0.92, 1.48, 4),
    ...rumpunOrganik(alat, -0.75, 5.35, 0.62, 1.45, 0.90, 1.45, 4),
    ...rumpunOrganik(alat, 0.15, 4.75, 0.82, 1.15, 0.72, 1.15, 3),
  ];

  return {
    batang: gabungGeo(btA),
    daun: gabungGeo(dnA),
    bahanBatang: bahanKayu(alat),
    bahanDaun: bahanDaun(alat, '#568d57', { map: teksturDaun(alat), alphaTest: 0.42, side: THREE.DoubleSide }, 0.044),
  };
}
