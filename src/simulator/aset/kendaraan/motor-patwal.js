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
  const lengan = (r1, r2, l) => new THREE.LatheGeometry([[0, r1 * 0.9], [r1 * 0.72, r1 * 0.62], [r1, 0], [r2, -l], [r2 * 0.72, -l - r2 * 0.62], [0, -l - r2 * 0.9]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 10);
  const lenganAtas = new THREE.Mesh(lengan(0.062, 0.05, 0.3), B[jk]), lenganBawah = new THREE.Mesh(lengan(0.05, 0.038, 0.26), B[jk]);
  const tangan = new THREE.Mesh(alat.gabungGeo([new THREE.SphereGeometry(1, 9, 7).scale(0.042, 0.062, 0.03).translate(0, -0.325, 0), ...[-1.5, -0.5, 0.5, 1.5].map((q) => new THREE.CapsuleGeometry(0.011, 0.045, 2, 5).rotateZ(q * 0.1).translate(q * 0.021, -0.4, 0)), new THREE.CapsuleGeometry(0.012, 0.03, 2, 5).rotateZ(sisi * 0.8).translate(-sisi * 0.05, -0.33, 0)]), B.sarung);
  siku.add(lenganBawah, tangan); bahu.add(lenganAtas, siku); g.add(bahu);

  Object.assign(g.userData, { bahu, siku, sisi, strobo: [{ x: 0, y: 1.12, z: 0.95, w: 0.3, warna: sisi > 0 ? '#2f7bff' : '#ff2f45', fase: sisi > 0 ? 1 : 0, ukuran: 2.4 }] });
  return g;
}
