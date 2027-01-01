// ASET (V3 · threejs-skills r188): warga akhir permainan dengan anatomi LatheGeometry meruncing & 5 gaya aksesori (termasuk topi lidah melengkung).
// Wajib mengembalikan bagian yang sama dengan orang.js.
import * as THREE from 'three';
import orang, { bentukOrang, warnaOrang } from './orang.js';

export default function warga(alat, { nomor = 0 } = {}) {
  const { acak, pilih } = alat, warna = warnaOrang(alat), G = bentukOrang(alat);
  const baju = warna.baju[nomor % warna.baju.length];
  const rambut = pilih(warna.rambut);
  const gaya = nomor % 5;
  const hasil = orang(alat, {
    baju, celana: pilih(warna.celana), kulit: pilih(warna.kulit), rambut: gaya === 1 ? null : rambut,
    tambahan: (b, M) => {
      if (gaya === 1) {
        const wTopi = warna.baju[(nomor + 3) % warna.baju.length];
        b.add(M(G.topi, wTopi, 0, 1.60, 0.002), M(G.lidahTopi, wTopi, 0, 1.605, -0.05));
      } else if (gaya === 2) {
        const wTas = pilih(warna.tas);
        b.add(M(G.ransel, wTas, 0, 1.15, 0.135), M(G.sakuRansel, warna.celana[0], 0, 1.07, 0.185));
      } else if (gaya === 3) {
        b.add(M(new THREE.BoxGeometry(0.11, 0.22, 0.02), warna.baju[4], 0, 1.24, -0.105));
      } else if (gaya === 4) {
        b.add(M(new THREE.BoxGeometry(0.18, 0.036, 0.02), warna.headphone, 0, 1.582, -0.11));
      }
    },
  });
  hasil.g.scale.setScalar(acak(0.95, 1.08));
  return hasil;
}
