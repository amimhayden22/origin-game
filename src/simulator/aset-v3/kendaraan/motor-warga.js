// ASET (V3 · threejs-skills r188): motor warga dengan cat clearcoat PBR, knalpot/setang/behel lengkung TubeGeometry.
// Ukuran sekitar 0,75 x 1,9 x 2,0 m, menghadap -z, roda menyentuh y = 0.
import * as THREE from 'three';
import { motorDasar } from './bagian/motor-dasar.js';

export default function motorWarga(alat, { warna = '#d8424f' } = {}) {
  const { Rakit, bayang, cat } = alat;
  const k = new Rakit();
  motorDasar(alat, k);
  k.kotak('putih', 0.34, 0.045, 0.46, 0, 0.74, -0.18, 0.14)
    .kotak('gelap', 0.16, 0.14, 0.04, 0, 0.78, -0.64, -0.22);
  const catMotor = new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.22, metalness: 0.34, clearcoat: 0.92, clearcoatRoughness: 0.09 });
  const g = k.jadi({ ...cat(warna), cat: catMotor });
  g.add(bayang(0.62, 2.02));
  return g;
}
