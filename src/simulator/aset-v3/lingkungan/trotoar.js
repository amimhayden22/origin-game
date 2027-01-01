// ASET (V3 · threejs-skills r188): trotoar dengan MeshPhysicalMaterial diffuseRoughness, bumpMap nat ubin NoColorSpace, & jalur pemandu kuning.
// Teksturnya aset/tekstur/trotoar.webp.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m).
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function trotoar(alat) {
  const { UKURAN: { BAHU, POTONG }, mutu, bidang, mergeGeometries, sekali, tekstur } = alat;

  const warnai = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count, c = new THREE.Color(hex), arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };

  const dasar = warnai(lajur(alat, 3.4, 0.22, BAHU + 1.7, 0.05, 3.4, 60 / 18), '#d4d6de');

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
    pita(0.32, BAHU + 0.34, 0.1615, '#adb1bd', 60 / 18),
    pita(0.36, BAHU + 1.14, 0.1635, '#ecc240', 60 / 30), // jalur pemandu kuning disabilitas
    pita(0.24, BAHU + 3.28, 0.1615, '#a8adb8', 60 / 18),
  ]);

  // bumpMap relief nat ubin & alur jalur pemandu (NoColorSpace per threejs-textures!)
  const bumpTex = sekali('bumpTrotoarV3', () => {
    const t = bidang(128, 128, (x, w, h) => {
      x.fillStyle = '#909090'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#2a2a2a';
      for (let i = 0; i < 4; i++) {
        x.fillRect(i * (w / 4), 0, 3, h);
        x.fillRect(0, i * (h / 4), w, 3);
      }
      // alur garis timbul halus untuk efek guiding block saat kena cahaya miring
      x.fillStyle = '#d8d8d8';
      for (let i = 0; i < 8; i++) x.fillRect(8 + i * 15, 4, 6, h - 8);
    });
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });

  const bahan = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: tekstur('trotoar', true, 1, 1, mutu === 'tinggi' ? 8 : 4),
    bumpMap: bumpTex, bumpScale: 0.02,
    roughness: 0.80, metalness: 0.0, diffuseRoughness: 0.58,
    vertexColors: true, dithering: true,
  });

  return { geo, bahan };
}
