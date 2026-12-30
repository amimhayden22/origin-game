// ASET: pelataran di depan gedung, lantai batu dengan nat.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function pelataran(alat) {
  const { UKURAN: { BAHU }, acak, bidang, permukaan } = alat;
  const t = bidang(256, 256, (x, w, h) => {
    x.fillStyle = '#6f6a63'; x.fillRect(0, 0, w, h); const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = 150 + acak(-14, 12); x.fillStyle = `rgb(${c | 0},${(c * 0.975) | 0},${(c * 0.93) | 0})`; x.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); }
    for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(40,36,32,0.10)' : 'rgba(255,250,240,0.09)'; x.fillRect(Math.random() * w, Math.random() * h, acak(1, 4), acak(1, 4)); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { geo: lajur(alat, 12, 0.16, BAHU + 14.4, 0.05, 4, 4), bahan: permukaan('#ffffff', { map: t, kuat: 3, kasar: [0.98, 0.42] }) };
}
