// ASET: "asasin" di trotoar yang menimpuk pejabat. Hoodie ungu, kacamata hitam, bandana merah. Lucu, bukan seram.
// Tinggi sekitar 2,6 m (sengaja dibesarkan supaya kelihatan dari jauh), menghadap -z.
// Wajib mengembalikan bagian yang sama dengan orang.js, ditambah pistol (Group di tangan kanan, tampil saat memakai pistol air).
import * as THREE from 'three';
import pistolAir from '../barang/pistol-air.js';
import orang, { warnaOrang } from './orang.js';

export default function asasin(alat) {
  const { std } = alat;
  const warna = warnaOrang(alat);
  const hasil = orang(alat, { baju: std('#5a4691', 0.8), celana: warna.celana[0], kulit: warna.kulit[1], tambahan: (b, M) => b.add(
    M(new THREE.SphereGeometry(0.15, 14, 10), std('#4a3a7a', 0.85), 0, 1.595, 0.035), M(new THREE.BoxGeometry(0.2, 0.055, 0.03), std('#0b0d14', 0.15, 0.4), 0, 1.6, -0.112), M(new THREE.BoxGeometry(0.19, 0.09, 0.05), std('#e23b45', 0.7), 0, 1.515, -0.1)) });
  hasil.g.scale.setScalar(1.5);
  hasil.pistol = pistolAir(alat); hasil.tangan[1].add(hasil.pistol);
  return hasil;
}
