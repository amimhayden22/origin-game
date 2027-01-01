// ASET: pejabat yang turun dari mobil di akhir permainan. Jas gelap, dasi merah, peci hitam.
// Tinggi sekitar 1,95 m, menghadap -z. Wajib mengembalikan bagian yang sama dengan orang.js.
import * as THREE from 'three';
import orang, { warnaOrang } from './orang.js';

export default function pejabat(alat) {
  const { std } = alat;
  const jas = std('#1a223b', 0.56), kerahJas = std('#141b31', 0.52), kemeja = std('#f5f7fc', 0.68);
  const dasi = std('#c93242', 0.55), peci = std('#0b0d15', 0.92), emas = std('#f2c85b', 0.26, 0.85), rambut = std('#181920', 0.9);
  const hasil = orang(alat, {
    baju: jas, celana: jas, kulit: warnaOrang(alat).kulit[0], solPutih: false,
    tambahan: (b, M) => {
      // kemeja putih, kerah V jas, kancing emas, saputangan saku, pin emas, dasi simpul + penjepit, gesper, dan peci beludru
      const kerahL = M(new THREE.BoxGeometry(0.05, 0.24, 0.022), kerahJas, -0.068, 1.24, -0.108); kerahL.rotation.z = -0.22;
      const kerahR = M(new THREE.BoxGeometry(0.05, 0.24, 0.022), kerahJas, 0.068, 1.24, -0.108); kerahR.rotation.z = 0.22;
      b.add(
        M(new THREE.BoxGeometry(0.115, 0.30, 0.022), kemeja, 0, 1.245, -0.103),
        M(new THREE.CylinderGeometry(0.062, 0.072, 0.044, 10), kemeja, 0, 1.405, 0),
        kerahL, kerahR,
        M(new THREE.BoxGeometry(0.046, 0.04, 0.026), dasi, 0, 1.355, -0.116), // simpul dasi
        M(new THREE.BoxGeometry(0.044, 0.26, 0.02), dasi, 0, 1.21, -0.114),
        M(new THREE.BoxGeometry(0.048, 0.012, 0.025), emas, 0, 1.23, -0.117), // klip dasi
        M(new THREE.BoxGeometry(0.036, 0.028, 0.012), emas, 0.095, 1.28, -0.112), // pin jas
        M(new THREE.BoxGeometry(0.056, 0.018, 0.014), kemeja, -0.105, 1.255, -0.11), // saputangan saku
        M(new THREE.SphereGeometry(0.012, 6, 5), emas, 0, 1.07, -0.112), // kancing jas
        M(new THREE.SphereGeometry(0.012, 6, 5), emas, 0, 0.99, -0.108),
        M(new THREE.BoxGeometry(0.05, 0.034, 0.022), emas, 0, 0.885, -0.102), // gesper
        // rambut samping rapi + peci hitam khas Indonesia
        M(new THREE.SphereGeometry(0.118, 12, 8, 0, Math.PI, Math.PI * 0.30, Math.PI * 0.35).scale(0.95, 1.06, 1), rambut, 0, 1.575, 0.004),
        M(new THREE.CylinderGeometry(0.110, 0.120, 0.118, 18).scale(0.98, 1, 1.10), peci, 0, 1.675, 0.002),
        M(new THREE.BoxGeometry(0.03, 0.01, 0.18), std('#161822', 0.85), 0, 1.734, 0.002),
      );
    },
  });
  hasil.g.scale.setScalar(1.12);
  return hasil;
}
