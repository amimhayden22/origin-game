// ASET (V3 · threejs-skills r188): pohon angsana boulevard dengan batang & dahan menanjak melengkung TubeGeometry + tajuk rimbun.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. Pangkal batang di y = 0.
import * as THREE from 'three';
import { bahanDaun, bahanKayu, cabangLengkung, rumpunOrganik, teksturDaun } from './bagian/daun.js';

export default function pohonAngsana(alat) {
  const { PI, gabungGeo } = alat;
  // pangkal berakar + batang ramping jenjang melengkung lembut
  const btA = [
    new THREE.CylinderGeometry(0.24, 0.39, 0.75, 7).translate(0, 0.375, 0),
    cabangLengkung([[0, 0, 0], [0.06, 1.4, -0.05], [-0.04, 2.8, 0.06], [0.06, 4.0, 0]], 0.30, 0.17, 6, 7),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    btA.push(cabangLengkung([
      [0.06, 3.65, 0],
      [ca * 0.62, 4.85, sa * 0.62],
      [ca * 1.18, 5.95 + (i % 2) * 0.25, sa * 1.18],
    ], 0.14, 0.06, 5, 5));
    const b = a - 0.45;
    btA.push(cabangLengkung([
      [ca * 0.62, 4.85, sa * 0.62],
      [Math.cos(b) * 1.35, 5.45, Math.sin(b) * 1.35],
    ], 0.075, 0.035, 3, 5));
  }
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
