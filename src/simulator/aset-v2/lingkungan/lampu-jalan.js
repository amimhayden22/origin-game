// ASET: lampu jalan. Tinggi 6,4 m, pangkal tiang di titik nol, lengannya menjulur ke -x (ke arah jalan untuk sisi kanan).
// Wajib dikembalikan: { rangka, lampu, bahanRangka, bahanLampu }. Masing-masing satu geometri, karena digambar banyak sekaligus.
// Kepala lampunya harus tetap di x = -1,7 dan y = 6,35: pendar dan genangan cahayanya dipasang mesin game di situ.
import * as THREE from 'three';

export default function lampuJalan(alat) {
  const { gabungGeo, std, nyala } = alat;
  const rangka = gabungGeo([
    // umpak dasar bersegi delapan + cincin flensa di y = 0
    new THREE.CylinderGeometry(0.135, 0.16, 0.50, 8).translate(0, 0.25, 0),
    new THREE.CylinderGeometry(0.115, 0.135, 0.12, 8).translate(0, 0.56, 0),
    // batang tiang meruncing modern + cincin dekoratif + tutup puncak
    new THREE.CylinderGeometry(0.068, 0.105, 5.75, 8).translate(0, 3.48, 0),
    new THREE.CylinderGeometry(0.095, 0.095, 0.07, 8).translate(0, 5.82, 0),
    new THREE.CylinderGeometry(0.035, 0.072, 0.14, 8).translate(0, 6.42, 0),
    // lengan lengkung bertingkat menuju kepala lampu + penopang diagonal bawah
    new THREE.BoxGeometry(0.92, 0.085, 0.09).rotateZ(-0.24).translate(-0.44, 6.18, 0),
    new THREE.BoxGeometry(0.88, 0.075, 0.085).rotateZ(-0.08).translate(-1.25, 6.36, 0),
    new THREE.BoxGeometry(0.95, 0.045, 0.055).rotateZ(-0.48).translate(-0.44, 5.86, 0),
    // rumah kap lampu LED aerodinamis (cobra-head) tepat di atas diffuser x = -1,7 y = 6,35
    new THREE.BoxGeometry(0.84, 0.075, 0.26).translate(-1.70, 6.415, 0),
    new THREE.BoxGeometry(0.64, 0.045, 0.20).translate(-1.68, 6.465, 0),
  ]);
  const lampu = gabungGeo([
    new THREE.BoxGeometry(0.68, 0.052, 0.22).translate(-1.70, 6.35, 0),
  ]);
  return {
    rangka,
    lampu,
    bahanRangka: std('#596482', 0.44, 0.68),
    bahanLampu: nyala('#ffe2b0'),
  };
}
