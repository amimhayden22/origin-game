// ASET: "asasin" di trotoar yang menimpuk pejabat. Hoodie ungu, kacamata hitam, bandana merah. Lucu, bukan seram.
// Tinggi sekitar 2,6 m (sengaja dibesarkan supaya kelihatan dari jauh), menghadap -z.
// Wajib mengembalikan bagian yang sama dengan orang.js, ditambah pistol (Group di tangan kanan, tampil saat memakai pistol air).
import * as THREE from 'three';
import pistolAir from '../barang/pistol-air.js';
import orang, { warnaOrang } from './orang.js';

export default function asasin(alat) {
  const { PI, std } = alat, W = warnaOrang(alat), M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const hoodie = std('#5a4691', 0.85), gelap = std('#0b0d14', 0.12, 0.4), merah = std('#d9333f', 0.75), tali = std('#e8e4f4', 0.7);
  const aksesoris = [
    ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.031, 10, 8).scale(1.15, 0.85, 0.45), gelap, a * 0.041, 0.016, -0.108)), M(new THREE.CapsuleGeometry(0.006, 0.16, 2, 6).rotateZ(PI / 2), gelap, 0, 0.022, -0.103),
    M(new THREE.SphereGeometry(0.124, 14, 7, PI, PI, PI * 0.52, PI * 0.36).scale(0.94, 1.14, 1.02), merah, 0, 0, -0.004), M(new THREE.ConeGeometry(0.07, 0.11, 10).rotateX(PI).scale(1, 1, 0.45), merah, 0, -0.125, -0.085),
  ];
  const tambahan = [M(new THREE.TorusGeometry(0.115, 0.04, 8, 16).rotateX(PI / 2 - 0.3).scale(1, 0.8, 0.85), hoodie, 0, 1.46, 0.02), M(new THREE.CapsuleGeometry(0.07, 0.1, 3, 10).rotateZ(PI / 2).scale(1, 0.75, 0.3), std('#4c3a80', 0.9), 0, 1.0, -0.098), ...[-1, 1].map((a) => M(new THREE.CapsuleGeometry(0.005, 0.12, 2, 5), tali, a * 0.03, 1.36, -0.122))];
  const hasil = orang(alat, { baju: hoodie, celana: W.celana[0], kulit: W.kulit[1], gaya: 'hijab', kain: hoodie, muka: false, lengan: 'panjang', sepatu: W.sepatu[1], aksesoris, tambahan });
  hasil.g.scale.setScalar(1.5);
  hasil.pistol = pistolAir(alat); hasil.tangan[1].add(hasil.pistol);
  return hasil;
}
