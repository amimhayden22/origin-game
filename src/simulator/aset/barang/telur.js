// ASET (V4): telur yang dilempar asasin, ujung atasnya meruncing dan kulitnya berbintik. Tinggi sekitar 0,44 m.
// Titik nol di tengah. Mesin game yang menggerakkan dan memutarnya. Ukurannya sengaja dibesarkan supaya kelihatan saat melayang.
import * as THREE from 'three';

const jari = (y) => 0.17 * Math.sqrt(Math.max(0, 1 - (y / 0.22) ** 2)) * (1 - 0.95 * y); // lebar telur di ketinggian y

export default function telur(alat) {
  const { PI, padatkan, sekali, std, mergeGeometries } = alat;
  const { kulit, bintik } = sekali('telurV4', () => {
    const garis = Array.from({ length: 13 }, (_, i) => { const y = -0.22 * Math.cos((i / 12) * PI); return new THREE.Vector2(jari(y), y); });
    const titik = Array.from({ length: 16 }, (_, i) => {
      const y = 0.15 - (i / 15) * 0.3, a = i * 2.4, r = jari(y), arah = new THREE.Vector3(Math.sin(a), y * 3.2 + 0.1, Math.cos(a)).normalize();
      return new THREE.CircleGeometry(0.008 + (i % 4) * 0.0035, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), arah)).translate(Math.sin(a) * r + arah.x * 0.0025, y + arah.y * 0.0025, Math.cos(a) * r + arah.z * 0.0025);
    });
    return { kulit: new THREE.LatheGeometry(garis, 18), bintik: mergeGeometries(titik) };
  });
  const g = new THREE.Group(); g.add(new THREE.Mesh(kulit, std('#fbe6c8', 0.42)), new THREE.Mesh(bintik, std('#b98a5e', 0.6)));
  padatkan(g); return g;
}
