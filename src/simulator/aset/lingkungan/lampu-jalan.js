// ASET: lampu jalan. Tinggi 6,5 m, pangkal tiang di titik nol, lengannya menjulur ke -x (ke arah jalan untuk sisi kanan).
// Wajib dikembalikan: { rangka, lampu, bahanRangka, bahanLampu }. Masing-masing satu geometri, karena digambar banyak sekaligus.
// Kepala lampunya harus tetap di x = -1,7 dan y = 6,35: pendar dan genangan cahayanya dipasang mesin game di situ.
import * as THREE from 'three';

export default function lampuJalan(alat) {
  const { gabungGeo, std, nyala } = alat, V = (t) => t.map(([x, y]) => new THREE.Vector2(x, y));
  const tiang = new THREE.LatheGeometry(V([[0.17, 0], [0.17, 0.1], [0.12, 0.16], [0.11, 0.9], [0.085, 0.96], [0.06, 5.4]]), 9);
  const lengan = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 5.35, 0], [-0.12, 6.05, 0], [-0.62, 6.42, 0], [-1.35, 6.44, 0]].map((t) => new THREE.Vector3(...t))), 9, 0.045, 6);
  return {
    rangka: gabungGeo([tiang, lengan, new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.42, 0.11, 0.15).translate(-1.7, 6.36, 0)]),
    lampu: new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.34, 0.05, 0.12).translate(-1.7, 6.36, 0),
    bahanRangka: std('#4a5157', 0.45, 0.55), bahanLampu: nyala('#ffe0ac'),
  };
}
