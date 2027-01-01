// ASET: kerb hitam putih di pinggir aspal dengan profil miring (kanstin) khas jalan kota Indonesia.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import * as THREE from 'three';

export default function kerb(alat) {
  const { UKURAN: { BAHU, POTONG }, acak, bidang, kusam, mergeGeometries } = alat;
  const kerbTex = bidang(128, 512, (x, w, h) => {
    // blok cat putih gading & hitam arang khas kanstin jalan raya, lengkap dengan tekstur beton dan sambungan
    x.fillStyle = '#dedbd2'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#20242e'; x.fillRect(0, 0, w, h / 2);
    // bintik butiran beton dan sedikit jejak debu jalan
    for (let i = 0; i < 650; i++) {
      x.fillStyle = Math.random() < 0.52 ? 'rgba(18,16,14,0.16)' : 'rgba(255,255,255,0.08)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(1, 6), acak(1, 5));
    }
    // garis nat/sambungan antar blok kanstin setiap 1 meter
    for (const y of [0, h / 2]) {
      x.fillStyle = 'rgba(0,0,0,0.52)'; x.fillRect(0, y, w, 4);
      x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, y + 4, w, 2);
    }
    // sedikit gelapkan tepi bawah yang dekat aspal (u dekat 0)
    const grad = x.createLinearGradient(0, 0, w * 0.35, 0);
    grad.addColorStop(0, 'rgba(12,14,20,0.34)'); grad.addColorStop(1, 'rgba(12,14,20,0)');
    x.fillStyle = grad; x.fillRect(0, 0, w * 0.35, h);
  });
  kerbTex.wrapS = kerbTex.wrapT = THREE.RepeatWrapping;
  kerbTex.anisotropy = 4;

  // profil kanstin miring menghadap jalan (lebar 0.20 m, tinggi 0.25 m, y = -0.075..0.175, x = BAHU-0.02..BAHU+0.18)
  const buatSisi = (a) => {
    const xDalam = BAHU - 0.02, xMiring = BAHU + 0.04, xLuar = BAHU + 0.18;
    const yBawah = -0.075, yTekuk = 0.11, yAtas = 0.175;
    const profil = [
      [xDalam, yBawah, 0.0],
      [xDalam, yTekuk, 0.26],
      [xMiring, yAtas, 0.45],
      [xLuar, yAtas, 0.72],
      [xLuar, yBawah, 1.0],
    ];
    const P = [], N = [], U = [];
    const z0 = -POTONG / 2, z1 = POTONG / 2, v0 = z0 / 2, v1 = z1 / 2;
    for (let i = 0; i < profil.length - 1; i++) {
      const [xA, yA, uA] = profil[i], [xB, yB, uB] = profil[i + 1];
      const dx = (xB - xA) * a, dy = yB - yA, l = Math.hypot(dx, dy) || 1;
      // normal menghadap keluar dari penampang kanstin
      const nx = (a > 0 ? -dy : dy) / l, ny = (a > 0 ? dx : -dx) / l;
      const p0 = [a * xA, yA, z0], p1 = [a * xA, yA, z1], p2 = [a * xB, yB, z1], p3 = [a * xB, yB, z0];
      const uvs = [[uA, v0], [uA, v1], [uB, v1], [uB, v0]];
      const pts = [p0, p1, p2, p3];
      const urut = a > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const j of urut) { P.push(...pts[j]); N.push(nx, ny, 0); U.push(...uvs[j]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    return g;
  };

  return { geo: mergeGeometries([buatSisi(-1), buatSisi(1)]), bahan: kusam('#ffffff', { map: kerbTex }) };
}
