// ASET: rumput di belakang trotoar, tempat pohon berdiri. Teksturnya aset/tekstur/rumput.webp.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function rumput(alat) {
  const { PI, UKURAN: { BAHU, POTONG }, mutu, acak, kusam, mergeGeometries, tekstur } = alat;

  // Helai rumput berdiri bersilang berbagai arah + sedikit semburat bunga liar tropis, digabung ke geometri tanah (tetap 1 mesh).
  function rumputBerdiri(tanahG) {
    const tG = tanahG.index ? tanahG.toNonIndexed() : tanahG;
    const posT = tG.attributes.position, n0 = posT.count, cT = new Float32Array(n0 * 3);
    // tepi dekat trotoar & pelataran sedikit lebih gelap agar menyatu alami
    for (let i = 0; i < n0; i++) {
      const ax = Math.abs(posT.getX(i)) - (BAHU + 3.4);
      const pinggir = Math.min(ax, 5 - ax);
      const gelap = pinggir < 0.35 ? 0.78 : 0.94;
      cT[i * 3] = gelap; cT[i * 3 + 1] = gelap * 1.02; cT[i * 3 + 2] = gelap * 0.95;
    }
    tG.setAttribute('color', new THREE.BufferAttribute(cT, 3));

    const P = [], N = [], U = [], C = [];
    for (const a of [-1, 1]) for (let i = 0; i < 740; i++) {
      const x = a * (BAHU + 3.46 + 4.86 * Math.pow(Math.random(), 1.38));
      const z = acak(-POTONG / 2 + 0.12, POTONG / 2 - 0.12);
      const besar = acak(0.76, 1.38), u = Math.random(), v = Math.random(), tua = acak(0.78, 1.18);
      const berbunga = Math.random() < 0.055; // sesekali ujung kekuningan/bunga liar kecil
      const arahDasar = acak(-0.45, 0.45);
      for (let k = -1; k <= 1; k++) {
        const w = 0.036 * besar, h = acak(0.13, 0.30) * besar;
        const sudut = arahDasar + k * 0.55;
        const ca = Math.cos(sudut), sa = Math.sin(sudut);
        const px = x + k * 0.055, pz = z + acak(-0.03, 0.03);
        const miringX = (k * 0.08 + acak(-0.04, 0.04)) * ca, miringZ = acak(-0.07, 0.07);
        P.push(
          px - w * ca, 0.142, pz - w * sa,
          px + w * ca, 0.142, pz + w * sa,
          px + miringX, 0.142 + h, pz + miringZ,
        );
        for (let j = 0; j < 3; j++) {
          N.push(0, 1, 0);
          U.push(u, v + j * 0.01);
          if (j === 2 && berbunga && k === 0) {
            C.push(1.55, 1.38, 0.65);
          } else {
            const c = (j === 2 ? 1.52 : 0.60) * tua;
            C.push(c * 0.96, c * 1.04, c * 0.86);
          }
        }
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
    bahan: kusam('#a5b396', { map: tekstur('rumput', true, 1, 1, mutu === 'tinggi' ? 8 : 4), vertexColors: true, side: THREE.DoubleSide }),
  };
}
