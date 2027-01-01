// ASET (V4): pelataran di depan gedung, lantai batu bernat dengan lis tepi, jalur jalan kaki yang lebih terang, dan garis melintang tiap 15 m.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m).
import * as THREE from 'three';
import { lajur } from './bagian/lajur.js';

export default function pelataran(alat) {
  const { UKURAN: { BAHU, POTONG }, acak, bidang, mergeGeometries, permukaan } = alat;

  const dasar = lajur(alat, 12, 0.16, BAHU + 14.4, 0.05, 4, 4);
  const dG = dasar.index ? dasar.toNonIndexed() : dasar;
  const pos = dG.attributes.position, col = new Float32Array(pos.count * 3);
  const cTepi = new THREE.Color('#fbfaf8'), cDalam = new THREE.Color('#cfcdca');
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (Math.abs(pos.getX(i)) - (BAHU + 8.4)) / 12));
    const c = cTepi.clone().lerp(cDalam, t);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  dG.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const P = [], N = [], U = [], C = [];
  const tambahBidang = (x0, x1, z0, z1, y, hex) => {
    const c = new THREE.Color(hex);
    for (const a of [-1, 1]) {
      const xa = Math.min(a * x0, a * x1), xb = Math.max(a * x0, a * x1);
      const pts = [[xa, y, z1], [xb, y, z1], [xb, y, z0], [xa, y, z0]];
      const uvs = [[0, z1 / 4], [(xb - xa) / 4, z1 / 4], [(xb - xa) / 4, z0 / 4], [0, z0 / 4]];
      for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...pts[j]); N.push(0, 1, 0); U.push(...uvs[j]); C.push(c.r, c.g, c.b); }
    }
  };

  const zA = -POTONG / 2, zB = POTONG / 2;
  tambahBidang(BAHU + 8.42, BAHU + 9.05, zA, zB, 0.132, '#ffffff');
  tambahBidang(BAHU + 9.40, BAHU + 13.8, zA, zB, 0.131, '#f0eeea');
  for (let i = 0; i < 4; i++) {
    const zt = zA + 7.5 + i * 15;
    tambahBidang(BAHU + 9.05, BAHU + 15.2, zt - 0.18, zt + 0.18, 0.133, '#c4c0ba');
  }

  const hias = new THREE.BufferGeometry();
  hias.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  hias.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  hias.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  hias.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));

  // ubin batu bernat
  const ubin = bidang(256, 256, (x, w, h) => {
    x.fillStyle = '#6f6a63'; x.fillRect(0, 0, w, h); const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = 150 + acak(-14, 12); x.fillStyle = `rgb(${c | 0},${(c * 0.975) | 0},${(c * 0.93) | 0})`; x.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); }
    for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(40,36,32,0.10)' : 'rgba(255,250,240,0.09)'; x.fillRect(Math.random() * w, Math.random() * h, acak(1, 4), acak(1, 4)); }
  }); ubin.wrapS = ubin.wrapT = THREE.RepeatWrapping;
  return { geo: mergeGeometries([dG, hias]), bahan: permukaan('#ffffff', { map: ubin, kuat: 3, kasar: [0.98, 0.42], vertexColors: true }) };
}
