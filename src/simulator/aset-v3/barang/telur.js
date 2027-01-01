// ASET: telur yang dilempar asasin. Tinggi sekitar 0,44 m.
// Titik nol di tengah. Mesin game yang menggerakkan dan memutarnya. Ukurannya sengaja dibesarkan supaya kelihatan saat melayang.
import * as THREE from 'three';

export default function telur(alat) {
  const { padatkan, std } = alat;
  const g = new THREE.Group(), M = (geo, c, x = 0, y = 0, z = 0, kasar = 0.5) => { const m = new THREE.Mesh(geo, std(c, kasar)); m.position.set(x, y, z); g.add(m); };
  M(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.3, 1), '#fff4dc');
  padatkan(g); return g;
}
