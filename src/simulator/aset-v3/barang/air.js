// ASET: semprotan air dari pistol air. Panjang sekitar 1,6 m searah z.
// Titik nol di tengah. Mesin game yang menggerakkan dan memutarnya. Ukurannya sengaja dibesarkan supaya kelihatan saat melayang.
import * as THREE from 'three';

export default function air(alat) {
  const { PI, padatkan, std } = alat;
  const g = new THREE.Group(), M = (geo, c, x = 0, y = 0, z = 0, kasar = 0.5) => { const m = new THREE.Mesh(geo, std(c, kasar)); m.position.set(x, y, z); g.add(m); };
  M(new THREE.CapsuleGeometry(0.06, 1.5, 4, 8).rotateX(PI / 2), '#9fdcff', 0, 0, 0, 0.1);
  padatkan(g); return g;
}
