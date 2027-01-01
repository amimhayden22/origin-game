// ASET (V3 · threejs-skills r188): rumput tropis dengan helai melengkung 2-ruas alami & gradasi warna tanah-pucuk.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m).
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function rumput(alat) {
  const { UKURAN: { BAHU, POTONG }, mutu, acak, kusam, mergeGeometries, tekstur } = alat;

  // Helai rumput melengkung 2 ruas (3 segitiga per helai: pangkal + tekukan alami + pucuk runcing) digabung ke tanah (tetap 1 mesh).
  function rumputBerdiri(tanahG) {
    const tG = tanahG.index ? tanahG.toNonIndexed() : tanahG;
    const posT = tG.attributes.position, n0 = posT.count, cT = new Float32Array(n0 * 3);
    for (let i = 0; i < n0; i++) {
      const ax = Math.abs(posT.getX(i)) - (BAHU + 3.4);
      const pinggir = Math.min(ax, 5 - ax);
      const gelap = pinggir < 0.35 ? 0.76 : 0.94;
      cT[i * 3] = gelap; cT[i * 3 + 1] = gelap * 1.03; cT[i * 3 + 2] = gelap * 0.94;
    }
    tG.setAttribute('color', new THREE.BufferAttribute(cT, 3));

    const P = [], N = [], U = [], C = [];
    const tambahSegi = (p0, p1, p2, c0, c1, c2, u, v) => {
      P.push(...p0, ...p1, ...p2);
      N.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      U.push(u, v, u, v + 0.005, u, v + 0.01);
      C.push(...c0, ...c1, ...c2);
    };

    for (const a of [-1, 1]) for (let i = 0; i < 285; i++) {
      const x = a * (BAHU + 3.46 + 4.86 * Math.pow(Math.random(), 1.35));
      const z = acak(-POTONG / 2 + 0.14, POTONG / 2 - 0.14);
      const besar = acak(0.80, 1.38), u = Math.random(), v = Math.random(), tua = acak(0.80, 1.18);
      const berbunga = Math.random() < 0.07;
      const arahDasar = acak(-0.6, 0.6);
      for (let k = -1; k <= 1; k++) {
        const w0 = 0.036 * besar, w1 = w0 * 0.56, h = acak(0.15, 0.31) * besar;
        const sudut = arahDasar + k * 0.62, ca = Math.cos(sudut), sa = Math.sin(sudut);
        const px = x + k * 0.06, pz = z + acak(-0.035, 0.035);
        const lengX = (k * 0.11 + acak(-0.05, 0.05)) * ca, lengZ = acak(-0.08, 0.08);
        const y0 = 0.142, y1 = y0 + h * 0.54, y2 = y0 + h;

        const bL = [px - w0 * ca, y0, pz - w0 * sa];
        const bR = [px + w0 * ca, y0, pz + w0 * sa];
        const mL = [px + lengX * 0.35 - w1 * ca, y1, pz + lengZ * 0.35 - w1 * sa];
        const mR = [px + lengX * 0.35 + w1 * ca, y1, pz + lengZ * 0.35 + w1 * sa];
        const tip = [px + lengX, y2, pz + lengZ];

        const cAkar = [0.54 * tua, 0.62 * tua, 0.48 * tua];
        const cTengah = [0.96 * tua, 1.08 * tua, 0.86 * tua];
        const cPucuk = berbunga && k === 0 ? [1.60, 1.40, 0.62] : [1.48 * tua, 1.62 * tua, 1.24 * tua];

        tambahSegi(bL, bR, mR, cAkar, cAkar, cTengah, u, v);
        tambahSegi(bL, mR, mL, cAkar, cTengah, cTengah, u, v);
        tambahSegi(mL, mR, tip, cTengah, cTengah, cPucuk, u, v);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return mergeGeometries([tG, g]);
  }

  return {
    geo: rumputBerdiri(lajur(alat, 5, 0.2, BAHU + 5.9, 0.05, 3, 3)),
    bahan: kusam('#a5b596', { map: tekstur('rumput', true, 1, 1, mutu === 'tinggi' ? 8 : 4), vertexColors: true, side: THREE.DoubleSide }),
  };
}
