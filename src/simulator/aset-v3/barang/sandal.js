// ASET: sandal jepit yang dilempar asasin. Panjang sekitar 0,58 m, ujungnya menghadap -z.
// Dipakai juga di peci pejabat kalau kena.
// Titik nol di tengah. Mesin game yang menggerakkan dan memutarnya. Ukurannya sengaja dibesarkan supaya kelihatan saat melayang.
import * as THREE from 'three';

export default function sandal(alat) {
  const { PI, padatkan, std } = alat;
  const g = new THREE.Group(), M = (geo, c, x = 0, y = 0, z = 0, kasar = 0.5) => { const m = new THREE.Mesh(geo, std(c, kasar)); m.position.set(x, y, z); g.add(m); };
  M(new THREE.CapsuleGeometry(0.13, 0.32, 4, 12).rotateX(PI / 2).scale(1, 0.34, 1), '#f4f6fb');
  M(new THREE.CapsuleGeometry(0.115, 0.3, 4, 12).rotateX(PI / 2).scale(1, 0.34, 1), '#3da5ff', 0, 0.03, 0);
  for (const a of [-1, 1]) M(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6).rotateX(PI / 2 - 0.35).rotateY(a * 0.42), '#1f4ec2', a * 0.055, 0.09, -0.02);
  padatkan(g); return g;
}
