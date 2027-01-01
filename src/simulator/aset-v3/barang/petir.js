// ASET: petir energi yang diambil K 1 untuk mengisi sirine. Tinggi sekitar 2,4 m, melayang di atas cincin di aspal.
// Wajib dikembalikan: { g, b, c }. b = petirnya (diputar dan naik-turun oleh mesin game), c = cincin di aspal (membesar dan mengecil).
import * as THREE from 'three';

const bahanBersama = (alat) => alat.sekali('petir', () => {
  const { PI } = alat;
  const bentukPetir = new THREE.Shape([[0.18, 0.95], [-0.5, -0.12], [-0.06, -0.12], [-0.2, -0.95], [0.5, 0.16], [0.06, 0.16]].map(([a, b]) => new THREE.Vector2(a, b)));
  const geoPetir = new THREE.ExtrudeGeometry(bentukPetir, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0, -0.1);
  const bahanPetir = new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#ffb400', emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.3 }), geoCincin = new THREE.RingGeometry(0.95, 1.15, 40).rotateX(-PI / 2), bahanCincin = new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  return { geoPetir, bahanPetir, geoCincin, bahanCincin };
});

export default function petir(alat) {
  const { pijar } = alat, { geoPetir, bahanPetir, geoCincin, bahanCincin } = bahanBersama(alat);
  const g = new THREE.Group(), b = new THREE.Mesh(geoPetir, bahanPetir), c = new THREE.Mesh(geoCincin, bahanCincin), p = pijar('#ffc23c', 4.2, 0.55);
  b.position.y = p.position.y = 1.35; c.position.y = 0.06; g.add(b, c, p); return { g, b, c };
}
