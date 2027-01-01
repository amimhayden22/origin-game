// ASET (V3 · threejs-skills r188): "asasin" kocak dengan kacamata visor clearcoat/iridescence r188 & pita bandana lengkung TubeGeometry.
// Tinggi sekitar 2,6 m (sengaja dibesarkan supaya kelihatan dari jauh), menghadap -z.
// Wajib mengembalikan bagian yang sama dengan orang.js, ditambah pistol (Group di tangan kanan, tampil saat memakai pistol air).
import * as THREE from 'three';
import pistolAir from '../barang/pistol-air.js';
import orang, { warnaOrang } from './orang.js';

export default function asasin(alat) {
  const { PI, std } = alat, warna = warnaOrang(alat);
  const hoodie = std('#5a4691', 0.8), tudung = std('#48367a', 0.85), saku = std('#4e3c82', 0.84);
  const tali = std('#f0f2f8', 0.75), bingkai = std('#232838', 0.35, 0.65);
  const bandana = std('#e23b45', 0.72), tas = std('#242938', 0.76);

  // dua ekor simpul bandana berkibar melengkung + tali hoodie lengkung (CatmullRomCurve3 + TubeGeometry)
  const buatEkor = (s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.535, 0.125),
    new THREE.Vector3(s * 0.045, 1.51, 0.165),
    new THREE.Vector3(s * 0.085, 1.44, 0.19),
  ]), 8, 0.016, 5, false);
  const buatTali = (s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(s * 0.045, 1.40, -0.105),
    new THREE.Vector3(s * 0.052, 1.31, -0.122),
    new THREE.Vector3(s * 0.044, 1.22, -0.118),
  ]), 6, 0.007, 5, false);

  const hasil = orang(alat, {
    baju: hoodie, celana: warna.celana[0], kulit: warna.kulit[1], wajah: false,
    tambahan: (b, M) => {
      const taliTas = M(new THREE.BoxGeometry(0.044, 0.48, 0.24), tas, 0, 1.15, 0.005); taliTas.rotation.z = 0.56;
      b.add(
        M(new THREE.SphereGeometry(0.152, 14, 10).scale(1.0, 1.04, 1.06), tudung, 0, 1.595, 0.036),
        M(new THREE.TorusGeometry(0.115, 0.034, 7, 14).rotateX(PI / 2), tudung, 0, 1.435, 0.01),
        M(new THREE.BoxGeometry(0.24, 0.15, 0.04), saku, 0, 1.03, -0.105),
        M(buatTali(-1), tali, 0, 0, 0),
        M(buatTali(1), tali, 0, 0, 0),
        M(new THREE.BoxGeometry(0.214, 0.062, 0.024), bingkai, 0, 1.595, -0.108),
        M(new THREE.CylinderGeometry(0.112, 0.105, 0.10, 12).scale(0.98, 1, 1.08), bandana, 0, 1.515, -0.015),
        M(new THREE.ConeGeometry(0.075, 0.10, 6).rotateX(PI), bandana, 0, 1.445, -0.095),
        M(buatEkor(-1), bandana, 0, 0, 0),
        M(buatEkor(1), bandana, 0, 0, 0),
        taliTas,
        M(new THREE.BoxGeometry(0.20, 0.24, 0.10), tas, -0.06, 1.10, 0.14),
      );
    },
  });

  // threejs-materials r188: visor kacamata hitam mengkilap clearcoat + iridescence (memakai Min/Max r187+, bukan Range)
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: '#080b16', roughness: 0.06, metalness: 0.65,
    clearcoat: 1.0, clearcoatRoughness: 0.04,
    iridescence: 0.65, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 140, iridescenceThicknessMaximum: 380,
  });
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.048, 14, 1, true, PI * 0.68, PI * 0.64), visorMat);
  visor.position.set(0, 1.595, -0.012);
  hasil.badan.add(visor);

  hasil.g.scale.setScalar(1.5);
  hasil.pistol = pistolAir(alat); hasil.tangan[1].add(hasil.pistol);
  return hasil;
}
