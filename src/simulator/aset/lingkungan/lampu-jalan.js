// ASET: lampu jalan. Tinggi 6,4 m, pangkal tiang di titik nol, lengannya menjulur ke -x (ke arah jalan untuk sisi kanan).
// Wajib dikembalikan: { rangka, lampu, bahanRangka, bahanLampu }. Masing-masing satu geometri, karena digambar banyak sekaligus.
// Kepala lampunya harus tetap di x = -1,7 dan y = 6,35: pendar dan genangan cahayanya dipasang mesin game di situ.
import * as THREE from 'three';

export default function lampuJalan(alat) {
  const { gabungGeo, std, nyala } = alat;
  return {
    rangka: gabungGeo([new THREE.CylinderGeometry(0.07, 0.11, 6.4, 8).translate(0, 3.2, 0), new THREE.BoxGeometry(2, 0.08, 0.1).translate(-0.9, 6.4, 0)]),
    lampu: new THREE.BoxGeometry(0.7, 0.07, 0.24).translate(-1.7, 6.35, 0),
    bahanRangka: std('#5d6788', 0.5, 0.6), bahanLampu: nyala('#ffe0ac'),
  };
}
