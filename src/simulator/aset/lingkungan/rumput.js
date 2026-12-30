// ASET: rumput di belakang trotoar, tempat pohon berdiri. Teksturnya aset/tekstur/rumput.webp.
// Wajib dikembalikan: { geo, bahan, rumpun, bahanRumpun }. geo = tanahnya, sudah berisi sisi kiri dan kanan sepanjang satu potongan jalan
// (UKURAN.POTONG = 60 m), dan harus menyambung rapi di ujung-ujungnya. rumpun = satu rumpun rumput berdiri menghadap kamera (+z) dengan
// pangkal di y = 0; mesin game menyebarnya ratusan sekaligus (InstancedMesh) dengan ukuran dan warna yang beragam.
import * as THREE from 'three';
import { bahanDaun, daunData } from './bagian/daun.js';
import { lajur } from './bagian/lajur.js';

export default function rumput(alat) {
  const { UKURAN: { BAHU }, mutu, acak, permukaan, tekstur } = alat;
  const gambar = daunData(128, 64, (x, w, h) => {
    for (let i = 0; i < 74; i++) { const px = w * (0.5 + (Math.random() + Math.random() - 1) * 0.42), t = h * acak(0.45, 0.96), c = px + (px - w / 2) * 0.42 + acak(-9, 9), hj = 92 + acak(-20, 58) + (i / 74) * 26; x.fillStyle = `rgb(${(hj * 0.7) | 0},${hj | 0},${(hj * 0.36) | 0})`; x.beginPath(); x.moveTo(px - 1.7, h); x.quadraticCurveTo(px - 0.6, h - t * 0.6, c, h - t); x.quadraticCurveTo(px + 1.7, h - t * 0.55, px + 1.9, h); x.fill(); }
  }, [84, 112, 48]);
  const rumpun = new THREE.PlaneGeometry(0.62, 0.3, 1, 2).translate(0, 0.14, 0), n = rumpun.attributes.position.count, w = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const y = rumpun.attributes.position.getY(i); rumpun.attributes.normal.setXYZ(i, 0, 1, 0.25); w.fill(0.5 + 1.9 * Math.max(0, y), i * 3, i * 3 + 3); } rumpun.setAttribute('color', new THREE.BufferAttribute(w, 3)); // pangkalnya gelap, ujungnya terang
  return { geo: lajur(alat, 5, 0.2, BAHU + 5.9, 0.05, 3, 3), bahan: permukaan('#8f9673', { map: tekstur('rumput', true, 1, 1, mutu === 'tinggi' ? 8 : 4), kuat: 2.4, kasar: [1, 0.88] }), rumpun, bahanRumpun: bahanDaun(alat, '#b9c294', { map: gambar }, 0) };
}
