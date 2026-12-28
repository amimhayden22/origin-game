// ASET: pistol air mainan di tangan kanan asasin. Warnanya cerah supaya jelas ini mainan, bukan senjata sungguhan.
// Titik nol di bahu, karena menempel pada lengan yang menggantung ke bawah: genggamannya di sekitar y = -0,55.
import * as THREE from 'three';

export default function pistolAir(alat) {
  const { padatkan, std } = alat;
  const g = new THREE.Group(), M = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, std(c, 0.4)); m.position.set(x, y, z); g.add(m); };
  M(new THREE.BoxGeometry(0.07, 0.34, 0.1), '#35c46a', 0, -0.68, 0);
  M(new THREE.BoxGeometry(0.06, 0.1, 0.16), '#35c46a', 0, -0.55, 0.09);
  M(new THREE.SphereGeometry(0.085, 10, 8), '#ff9a2e', 0, -0.62, -0.1);
  padatkan(g); return g;
}
