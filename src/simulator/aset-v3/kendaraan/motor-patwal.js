// ASET (V3 · threejs-skills r188): motor patwal pembuka jalan dengan cat putih clearcoat & rompi/strip retroreflektif r188.
// Ukuran sekitar 1,0 x 1,95 x 2,0 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData: bahu dan siku (Group lengan yang melambai, titik putarnya di sendi), sisi, dan strobo (lihat mobil-patwal.js).
import * as THREE from 'three';
import { motorDasar } from './bagian/motor-dasar.js';

export default function motorPatwal(alat, { sisi = 1 } = {}) {
  const { Rakit, padatkan, bayang, B, cat } = alat;
  const k = new Rakit(), jk = motorDasar(alat, k, { polisi: true, sisiLambai: sisi });
  // threejs-materials r188: cat clearcoat + rompi & strip keselamatan retroreflectivity
  const catMotor = new THREE.MeshPhysicalMaterial({ color: '#f3f5fb', roughness: 0.20, metalness: 0.18, clearcoat: 0.95, clearcoatRoughness: 0.08 });
  const rompiRetro = new THREE.MeshPhysicalMaterial({ color: '#daf236', roughness: 0.42, metalness: 0.06, emissive: '#6f8214', emissiveIntensity: 0.26, retroreflectivity: 0.95 });
  const kuningRetro = new THREE.MeshPhysicalMaterial({ color: '#e6f43c', roughness: 0.34, metalness: 0.08, emissive: '#6a7812', emissiveIntensity: 0.26, retroreflectivity: 0.95 });
  const g = k.jadi({ ...cat('#f3f5fb'), cat: catMotor, rompiP: rompiRetro, kuningPol: kuningRetro });
  g.add(bayang(0.6, 2));

  // lengan yang melambai menyuruh minggir: strip reflektor & sarung tangan beribu jari
  const bahu = new THREE.Group(), siku = new THREE.Group(); bahu.position.set(sisi * 0.24, 1.44, 0.14); siku.position.set(0, -0.32, 0);
  const atasG = new THREE.Group(), bawahG = new THREE.Group();
  atasG.add(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.23, 4, 8).translate(0, -0.16, 0), B[jk]),
    new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.06, 0.036, 8).translate(0, -0.18, 0), B.putih),
  );
  bawahG.add(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.21, 4, 8).translate(0, -0.145, 0), B[jk]),
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.04, 8).translate(0, -0.255, 0), B.sarung),
    new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.105, 0.048).translate(0, -0.32, 0), B.sarung),
    new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 0.035).rotateZ(-sisi * 0.6).translate(-sisi * 0.048, -0.30, 0), B.sarung),
  );
  padatkan(atasG); padatkan(bawahG);
  siku.add(bawahG); bahu.add(atasG, siku); g.add(bahu);

  Object.assign(g.userData, { bahu, siku, sisi, strobo: [{ x: 0, y: 1.12, z: 0.95, w: 0.3, warna: sisi > 0 ? '#2f7bff' : '#ff2f45', fase: sisi > 0 ? 1 : 0, ukuran: 2.4 }] });
  return g;
}
