// ASET: "asasin" di trotoar yang menimpuk pejabat. Hoodie ungu, kacamata hitam, bandana merah. Lucu, bukan seram.
// Tinggi sekitar 2,6 m (sengaja dibesarkan supaya kelihatan dari jauh), menghadap -z.
// Wajib mengembalikan bagian yang sama dengan orang.js, ditambah pistol (Group di tangan kanan, tampil saat memakai pistol air).
import * as THREE from 'three';
import pistolAir from '../barang/pistol-air.js';
import orang, { warnaOrang } from './orang.js';

export default function asasin(alat) {
  const { std } = alat, warna = warnaOrang(alat);
  const hoodie = std('#5a4691', 0.8), tudung = std('#48367a', 0.85), saku = std('#4e3c82', 0.84);
  const tali = std('#f0f2f8', 0.75), kaca = std('#0a0d16', 0.12, 0.55), bingkai = std('#2b3040', 0.35, 0.65);
  const bandana = std('#e23b45', 0.72), tas = std('#242938', 0.76);
  const hasil = orang(alat, {
    baju: hoodie, celana: warna.celana[0], kulit: warna.kulit[1], wajah: false,
    tambahan: (b, M) => {
      // tudung hoodie berlapis, saku kanguru depan, tali hoodie putih, kacamata hitam gaya, bandana merah bersimpul belakang, dan tas selempang
      const simpulL = M(new THREE.BoxGeometry(0.036, 0.11, 0.018), bandana, -0.045, 1.50, 0.155); simpulL.rotation.set(0.35, 0, -0.32);
      const simpulR = M(new THREE.BoxGeometry(0.036, 0.11, 0.018), bandana, 0.045, 1.50, 0.155); simpulR.rotation.set(0.35, 0, 0.32);
      const taliTas = M(new THREE.BoxGeometry(0.044, 0.48, 0.24), tas, 0, 1.15, 0.005); taliTas.rotation.z = 0.56;
      b.add(
        // tudung hoodie + kerah tudung tebal
        M(new THREE.SphereGeometry(0.152, 14, 10).scale(1.0, 1.04, 1.06), tudung, 0, 1.595, 0.036),
        M(new THREE.TorusGeometry(0.115, 0.034, 7, 14).rotateX(Math.PI / 2), tudung, 0, 1.435, 0.01),
        // saku depan kanguru + 2 tali hoodie putih
        M(new THREE.BoxGeometry(0.24, 0.15, 0.04), saku, 0, 1.03, -0.105),
        M(new THREE.CylinderGeometry(0.007, 0.007, 0.18, 5), tali, -0.048, 1.31, -0.118),
        M(new THREE.CylinderGeometry(0.007, 0.007, 0.18, 5), tali, 0.048, 1.31, -0.118),
        // kacamata hitam trendi + gagang samping
        M(new THREE.BoxGeometry(0.21, 0.06, 0.026), bingkai, 0, 1.595, -0.11),
        M(new THREE.BoxGeometry(0.088, 0.046, 0.03), kaca, -0.052, 1.595, -0.115),
        M(new THREE.BoxGeometry(0.088, 0.046, 0.03), kaca, 0.052, 1.595, -0.115),
        // bandana merah menutup wajah bawah + simpul belakang
        M(new THREE.CylinderGeometry(0.112, 0.105, 0.10, 12).scale(0.98, 1, 1.08), bandana, 0, 1.515, -0.015),
        M(new THREE.ConeGeometry(0.075, 0.10, 6).rotateX(Math.PI), bandana, 0, 1.445, -0.095),
        simpulL, simpulR,
        // tas selempang isi amunisi lucu
        taliTas,
        M(new THREE.BoxGeometry(0.20, 0.24, 0.10), tas, -0.06, 1.10, 0.14),
      );
    },
  });
  hasil.g.scale.setScalar(1.5);
  hasil.pistol = pistolAir(alat); hasil.tangan[1].add(hasil.pistol);
  return hasil;
}
