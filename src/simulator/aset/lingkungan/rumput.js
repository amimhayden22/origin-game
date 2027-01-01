// ASET (V4): rumput di belakang trotoar, tempat pohon berdiri. Teksturnya aset/tekstur/rumput-v2.webp.
// Wajib dikembalikan: { geo, bahan, rumpun, bahanRumpun }. geo = tanahnya, sudah berisi sisi kiri dan kanan sepanjang satu potongan jalan
// (UKURAN.POTONG = 60 m), dan harus menyambung rapi di ujung-ujungnya. rumpun = satu rumpun rumput berdiri menghadap kamera (+z) dengan
// pangkal di y = 0: selembar gambar rumput rapat, ditambah beberapa helai melengkung di depannya. Mesin game menyebarnya ratusan sekaligus (InstancedMesh) dengan ukuran dan warna yang beragam.
import * as THREE from 'three';
import { bahanDaun, daunData } from './bagian/daun.js';
import { lajur } from './bagian/lajur.js';

export default function rumput(alat) {
  const { UKURAN: { BAHU }, mutu, acak, mergeGeometries, permukaan, tekstur } = alat;
  const gambar = daunData(128, 64, (x, w, h) => {
    for (let i = 0; i < 74; i++) { const px = w * (0.5 + (Math.random() + Math.random() - 1) * 0.42), t = h * acak(0.45, 0.96), c = px + (px - w / 2) * 0.42 + acak(-9, 9), hj = 92 + acak(-20, 58) + (i / 74) * 26; x.fillStyle = `rgb(${(hj * 0.7) | 0},${hj | 0},${(hj * 0.36) | 0})`; x.beginPath(); x.moveTo(px - 1.7, h); x.quadraticCurveTo(px - 0.6, h - t * 0.6, c, h - t); x.quadraticCurveTo(px + 1.7, h - t * 0.55, px + 1.9, h); x.fill(); }
  }, [84, 112, 48]);
  const lembar = new THREE.PlaneGeometry(0.62, 0.3, 1, 2).translate(0, 0.14, 0).toNonIndexed(), P = [...lembar.attributes.position.array], U = [...lembar.attributes.uv.array], C = [];
  for (let i = 1; i < P.length; i += 3) { const c = 0.5 + 1.9 * Math.max(0, P[i]); C.push(c, c, c); } // pangkalnya gelap, ujungnya terang
  for (const [x, z, tinggi, condong] of [[-0.17, 0.05, 0.25, -0.1], [0.02, 0.08, 0.31, 0.06], [0.19, 0.04, 0.22, 0.12]]) { // helai melengkung dua ruas
    const w = 0.013, a = [x - w, 0, z], b = [x + w, 0, z], c = [x + condong * 0.35 - w * 0.6, tinggi * 0.55, z + 0.02], d = [x + condong * 0.35 + w * 0.6, tinggi * 0.55, z + 0.02], e = [x + condong, tinggi, z + 0.07];
    for (const t of [a, b, d, a, d, c, c, d, e]) { P.push(...t); U.push(0.5, 0.04); const g = 0.55 + 3.1 * t[1]; C.push(g, g * 1.06, g * 0.86); }
  }
  const rumpun = new THREE.BufferGeometry(), n = P.length / 3; for (const [nama, isi, k] of [['position', P, 3], ['normal', Array.from({ length: n }, () => [0, 1, 0.25]).flat(), 3], ['uv', U, 2], ['color', C, 3]]) rumpun.setAttribute(nama, new THREE.Float32BufferAttribute(isi, k));

  // tanah di dekat trotoar dan pelataran sedikit lebih gelap
  const geo = mergeGeometries([[-2.35, 0.3, 0.8], [0, 4.4, 1], [2.35, 0.3, 0.8]].map(([geser, lebar, terang]) => {
    const g = lajur(alat, lebar, 0.2, BAHU + 5.9 + geser, 0.05, 3, 3), { position: p, uv } = g.attributes, w = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { uv.setX(i, uv.getX(i) + (Math.sign(p.getX(i)) * geser) / 3); w.set([terang, terang * 1.02, terang * 0.96], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(w, 3)); return g;
  }));
  return { geo, bahan: permukaan('#8f9673', { map: tekstur('rumput', true, 1, 1, mutu === 'tinggi' ? 8 : 4), kuat: 2.4, kasar: [1, 0.88], vertexColors: true }), rumpun, bahanRumpun: bahanDaun(alat, gambar, '#b9c294', 0) };
}
