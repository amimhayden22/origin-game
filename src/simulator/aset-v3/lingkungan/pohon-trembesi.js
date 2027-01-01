// ASET (V3 · threejs-skills r188): pohon trembesi dengan batang & 5 dahan melengkung organik TubeGeometry + banir akar + tajuk payung.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. Pangkal batang di y = 0.
import * as THREE from 'three';
import { bahanDaun, bahanKayu, cabangLengkung, rumpunOrganik, teksturDaun } from './bagian/daun.js';

export default function pohonTrembesi(alat) {
  const { PI, gabungGeo } = alat;
  // banir akar + batang utama melengkung organik (CatmullRomCurve3 + TubeGeometry meruncing)
  const btT = [
    new THREE.CylinderGeometry(0.32, 0.54, 0.75, 7).translate(0, 0.375, 0),
    cabangLengkung([[0, 0, 0], [0.08, 1.2, 0.04], [-0.04, 2.4, -0.05], [0, 3.25, 0]], 0.44, 0.24, 6, 7),
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.35;
    const ca = Math.cos(a), sa = Math.sin(a);
    // dahan primer membentang lebar melengkung ke atas seperti payung trembesi
    btT.push(cabangLengkung([
      [ca * 0.08, 2.95, sa * 0.08],
      [ca * 0.95, 3.85, sa * 0.95],
      [ca * 1.95, 4.55 + (i % 2) * 0.22, sa * 1.95],
    ], 0.18, 0.075, 5, 5));
    // cabang samping kecil menopang tepi tajuk
    const b = a + 0.42;
    btT.push(cabangLengkung([
      [ca * 0.95, 3.85, sa * 0.95],
      [Math.cos(b) * 1.65, 4.45, Math.sin(b) * 1.65],
    ], 0.09, 0.04, 3, 5));
  }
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
