// ASET: trotoar tempat orang berjalan, 3,4 m di luar kerb, lengkap dengan jalur pemandu (guiding block) kuning khas trotoar kota.
// Teksturnya aset/tekstur/trotoar.webp.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function trotoar(alat) {
  const { UKURAN: { BAHU, POTONG }, mutu, kusam, mergeGeometries, tekstur } = alat;

  const warnai = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count, c = new THREE.Color(hex), arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };

  // papan trotoar utama (sama persis dimensinya 21,2 x 0,22 x 60 m)
  const dasar = warnai(lajur(alat, 3.4, 0.22, BAHU + 1.7, 0.05, 3.4, 60 / 18), '#d4d6de');

  // jalur pemandu kuning (guiding block disabilitas) + lis pembatas tepi trotoar, digabung jadi 1 mesh
  const pita = (lebar, xTengah, yAtas, hex, uz) => {
    const P = [], N = [], U = [], C = [], col = new THREE.Color(hex), z0 = -POTONG / 2, z1 = POTONG / 2;
    for (const a of [-1, 1]) {
      const xa = a * (xTengah - lebar / 2), xb = a * (xTengah + lebar / 2);
      const xMin = Math.min(xa, xb), xMax = Math.max(xa, xb);
      const pts = [[xMin, yAtas, z1], [xMax, yAtas, z1], [xMax, yAtas, z0], [xMin, yAtas, z0]];
      const uvs = [[0, z1 / uz], [1, z1 / uz], [1, z0 / uz], [0, z0 / uz]];
      for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...pts[j]); N.push(0, 1, 0); U.push(...uvs[j]); C.push(col.r, col.g, col.b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  };

  const geo = mergeGeometries([
    dasar,
    pita(0.32, BAHU + 0.34, 0.1615, '#adb1bd', 60 / 18), // tepi dekat kanstin sedikit lebih teduh
    pita(0.36, BAHU + 1.14, 0.163, '#e8bf42', 60 / 30), // jalur pemandu kuning khas trotoar
    pita(0.24, BAHU + 3.28, 0.1615, '#a8adb8', 60 / 18), // bingkai tepi rumput
  ]);

  return {
    geo,
    bahan: kusam('#ffffff', { map: tekstur('trotoar', true, 1, 1, mutu === 'tinggi' ? 8 : 4), vertexColors: true }),
  };
}
