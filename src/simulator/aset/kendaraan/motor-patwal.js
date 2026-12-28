// ASET: motor patwal pembuka jalan. sisi = -1 untuk motor kiri, 1 untuk motor kanan.
// Ukuran sekitar 1,0 x 1,95 x 2,0 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData: bahu dan siku (Group lengan yang melambai, titik putarnya di sendi), sisi, dan strobo (lihat mobil-patwal.js).
import * as THREE from 'three';
import { motorDasar } from './bagian/motor-dasar.js';

export default function motorPatwal(alat, { sisi = 1 } = {}) {
  const { Rakit, bayang, B, cat } = alat;
  const k = new Rakit(), jk = motorDasar(alat, k, { polisi: true, sisiLambai: sisi }), g = k.jadi(cat('#f3f5fb'));
  g.add(bayang(0.6, 2));

  // lengan yang melambai menyuruh minggir
  const bahu = new THREE.Group(), siku = new THREE.Group(); bahu.position.set(sisi * 0.24, 1.44, 0.14); siku.position.set(0, -0.32, 0);
  const lenganAtas = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.23, 4, 8).translate(0, -0.16, 0), B[jk]);
  const lenganBawah = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.22, 4, 8).translate(0, -0.15, 0), B[jk]);
  const tangan = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.055).translate(0, -0.31, 0), B.sarung);
  siku.add(lenganBawah, tangan); bahu.add(lenganAtas, siku); g.add(bahu);

  Object.assign(g.userData, { bahu, siku, sisi, strobo: [{ x: 0, y: 1.12, z: 0.95, w: 0.3, warna: sisi > 0 ? '#2f7bff' : '#ff2f45', fase: sisi > 0 ? 1 : 0, ukuran: 2.4 }] });
  return g;
}
