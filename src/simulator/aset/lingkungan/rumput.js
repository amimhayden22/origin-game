// ASET: rumput di belakang trotoar, tempat pohon berdiri. Teksturnya aset/tekstur/rumput.webp.
// Wajib dikembalikan: { geo, bahan, geoJauh }. geoJauh = tanahnya saja tanpa helai, untuk bagian yang jauh.
// geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function rumput(alat) {
  const { UKURAN: { BAHU, POTONG }, mutu, acak, kusam, mergeGeometries, tekstur } = alat;
  // Helai rumput yang berdiri digabung ke geometri tanahnya, jadi tidak menambah draw call. Warnanya diambil dari tekstur yang sama.
  function rumputBerdiri(tanahG) {
    const P = [], N = [], U = [], C = [], I = [], n0 = tanahG.attributes.position.count; tanahG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n0 * 3).fill(0.92), 3));
    for (const a of [-1, 1]) for (let i = 0; i < 620; i++) {
      const x = a * (BAHU + 3.45 + 4.9 * Math.pow(Math.random(), 1.5)), z = acak(-POTONG / 2 + 0.1, POTONG / 2 - 0.1), besar = acak(0.75, 1.35), u = Math.random(), v = Math.random(), tua = acak(0.8, 1.15);
      for (let k = -1; k <= 1; k++) { const w = 0.034 * besar, h = acak(0.13, 0.27) * besar, px = x + k * 0.05, s = k * 0.09 + acak(-0.05, 0.05), q = P.length / 3; // sisi depannya menghadap kamera
        P.push(px - w, 0.14, z, px + w, 0.14, z, px + s, 0.14 + h, z + acak(-0.06, 0.06)); for (let j = 0; j < 3; j++) { N.push(0, 1, 0); U.push(u, v + j * 0.01); const c = (j === 2 ? 1.5 : 0.62) * tua; C.push(c, c, c * 0.9); } I.push(q, q + 1, q + 2); }
    }
    const g = new THREE.BufferGeometry(); for (const [n, d, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(d, k)); g.setIndex(I); return mergeGeometries([tanahG, g]);
  }
  const geo = rumputBerdiri(lajur(alat, 5, 0.2, BAHU + 5.9, 0.05, 3, 3)), geoJauh = new THREE.BufferGeometry(); for (const n in geo.attributes) geoJauh.setAttribute(n, geo.attributes[n]); geoJauh.setIndex(geo.index); geoJauh.setDrawRange(0, 72);
  return { geo, geoJauh, bahan: kusam('#a3a78c', { map: tekstur('rumput', true, 1, 1, mutu === 'tinggi' ? 8 : 4), vertexColors: true }) };
}
