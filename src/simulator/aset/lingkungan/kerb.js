// ASET: kerb hitam putih di pinggir aspal.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function kerb(alat) {
  const { UKURAN: { BAHU }, acak, bidang, permukaan } = alat;
  const kerbTex = bidang(64, 256, (x, w, h) => { x.fillStyle = '#d9d7cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#23262f'; x.fillRect(0, 0, w, h / 2); for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(20,18,16,.16)' : 'rgba(255,255,255,.07)'; x.fillRect(Math.random() * w, Math.random() * h, acak(1, 7), acak(1, 5)); } for (const y of [0, h / 2]) { x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, y, w, 2); } }); kerbTex.wrapS = kerbTex.wrapT = THREE.RepeatWrapping;
  kerbTex.anisotropy = 2;
  return { geo: lajur(alat, 0.2, 0.25, BAHU + 0.08, 0.05, 0.4, 2), bahan: permukaan('#ffffff', { map: kerbTex, kuat: 1.2, kasar: [0.8, 0.5] }) };
}
