// ASET: pelataran di depan gedung dengan pembagian jalur pedestrian, drop-off, dan dek batu gedung.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function pelataran(alat) {
  const { UKURAN: { BAHU, POTONG }, kusam, mergeGeometries, tekstur } = alat;

  const dasar = lajur(alat, 12, 0.16, BAHU + 14.4, 0.05, 6, 6);
  const dG = dasar.index ? dasar.toNonIndexed() : dasar;
  const pos = dG.attributes.position, col = new Float32Array(pos.count * 3);
  const cTepi = new THREE.Color('#8f8d96'), cDalam = new THREE.Color('#706e78');
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (Math.abs(pos.getX(i)) - (BAHU + 8.4)) / 12));
    const c = cTepi.clone().lerp(cDalam, t);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  dG.setAttribute('color', new THREE.BufferAttribute(col, 3));

  // lapisan pola arsitektural pelataran: lis beton tepi rumput + jalur masuk + nat pemisah blok tiap 15 m
  const P = [], N = [], U = [], C = [];
  const tambahBidang = (x0, x1, z0, z1, y, hex) => {
    const c = new THREE.Color(hex);
    for (const a of [-1, 1]) {
      const xa = Math.min(a * x0, a * x1), xb = Math.max(a * x0, a * x1);
      const pts = [[xa, y, z1], [xb, y, z1], [xb, y, z0], [xa, y, z0]];
      const uvs = [[0, z1 / 6], [(xb - xa) / 6, z1 / 6], [(xb - xa) / 6, z0 / 6], [0, z0 / 6]];
      for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...pts[j]); N.push(0, 1, 0); U.push(...uvs[j]); C.push(c.r, c.g, c.b); }
    }
  };

  const zA = -POTONG / 2, zB = POTONG / 2;
  tambahBidang(BAHU + 8.42, BAHU + 9.05, zA, zB, 0.132, '#aca9b0'); // lis batu tepi rumput
  tambahBidang(BAHU + 9.40, BAHU + 13.8, zA, zB, 0.131, '#9a969e'); // jalur pelataran terang
  // garis aksen melintang rapi tiap 15 m (4 blok pas di 60 m sehingga menyambung mulus)
  for (let i = 0; i < 4; i++) {
    const zt = zA + 7.5 + i * 15;
    tambahBidang(BAHU + 9.05, BAHU + 15.2, zt - 0.18, zt + 0.18, 0.133, '#7d7a84');
  }

  const hias = new THREE.BufferGeometry();
  hias.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  hias.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  hias.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  hias.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));

  return {
    geo: mergeGeometries([dG, hias]),
    bahan: kusam('#ffffff', { map: tekstur('dinding', true, 1, 1, 2), vertexColors: true }),
  };
}
