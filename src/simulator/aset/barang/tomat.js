// ASET: tomat yang dilempar asasin. Lebar sekitar 0,4 m.
// Titik nol di tengah. Mesin game yang menggerakkan dan memutarnya. Ukurannya sengaja dibesarkan supaya kelihatan saat melayang.
import * as THREE from 'three';

export default function tomat(alat) {
  const { padatkan, std } = alat;
  const g = new THREE.Group(), M = (geo, c, x = 0, y = 0, z = 0, kasar = 0.5) => { const m = new THREE.Mesh(geo, std(c, kasar)); m.position.set(x, y, z); g.add(m); };
  M(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 0.86, 1), '#e0302f', 0, 0, 0, 0.3);
  M(new THREE.ConeGeometry(0.1, 0.07, 5), '#3d8b4a', 0, 0.18, 0);
  padatkan(g); return g;
}
