// ASET (V4): pohon palem kelapa, batang melengkung beruas dengan pelepah menjuntai dan beberapa butir kelapa.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. Pangkal batang di y = 0.
import * as THREE from 'three';
import { acakTetap, bahanDaun, dahan } from './bagian/daun.js';

// Pelepah: pita terlipat di tulang tengahnya, naik dari pucuk batang lalu menjuntai. naik = sudut awalnya, turun = lengkungnya
function pelepah(panjang, naik, turun, ruas = 7) {
  const titik = [], uv = [], sisi = [], setengah = panjang * 0.27; let y = 0, z = 0;
  for (let i = 0; i <= ruas; i++) {
    const t = i / ruas, sudut = naik - turun * t ** 1.25, lipat = 0.4 + 0.45 * t;
    if (i) { y += (Math.sin(sudut) * panjang) / ruas; z -= (Math.cos(sudut) * panjang) / ruas; }
    for (const s of [-1, 0, 1]) { titik.push(s * setengah * Math.cos(lipat), y - Math.abs(s) * setengah * Math.sin(lipat) * Math.cos(sudut), z - Math.abs(s) * setengah * Math.sin(lipat) * Math.sin(sudut)); uv.push(0.5 + s * 0.5, t); }
    if (i) for (const k of [0, 1]) { const a = (i - 1) * 3 + k; sisi.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(sisi); g.computeVertexNormals();
  return g;
}

export default function pohonPalem(alat) {
  const { PI, gabungGeo, bidang, kusam, sekali, timbul } = alat, acak = acakTetap(5);
  const warnai = (g, f) => { const p = g.attributes.position, w = []; for (let i = 0; i < p.count; i++) w.push(...f(i, p)); g.setAttribute('color', new THREE.Float32BufferAttribute(w, 3)); return g; };
  const bahanBatang = sekali('bahanBatangPalemV4', () => {
    // satu ulangan = empat ruas bekas pelepah
    const map = bidang(128, 256, (x, w, h) => {
      const r = acakTetap(9); x.fillStyle = '#9a8b78'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(74,62,50,0.25)'; x.fillRect(r() * w, r() * h, 1.5 + r() * 2, 6 + r() * 20); }
      for (let i = 0; i < 4; i++) for (let k = 0; k < w; k += 4) { const y = i * 64 + 6 + Math.sin((k / w) * PI * 2) * 4; x.fillStyle = 'rgba(58,46,36,0.72)'; x.fillRect(k, y, 4, 7); x.fillStyle = 'rgba(206,192,170,0.55)'; x.fillRect(k, y + 7, 4, 6); }
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping; return kusam('#ffffff', { map, normalMap: timbul(map.image, { kuat: 3 }), vertexColors: true });
  });

  const px = 0.66, py = 6.5, putih = () => [1, 1, 1];
  const batang = [
    warnai(dahan([[0, -0.05, 0], [0.03, 0.7, 0.01], [0.14, 2.4, 0.02], [0.32, 4.4, -0.02], [px, py, 0]], (t) => 0.165 - 0.055 * t + 0.15 * Math.max(0, 1 - t * 7) ** 2, 16, 10, { keliling: 1, perMeter: 0.85 }), putih),
    // pangkal pelepah yang membungkus pucuk
    warnai(dahan([[px - 0.02, py - 0.22, 0], [px + 0.03, py + 0.12, 0], [px + 0.05, py + 0.42, 0]], (t) => 0.13 + 0.05 * Math.sin(t * PI) - 0.1 * t ** 3, 4, 8, { keliling: 1 }), () => [0.72, 0.78, 0.42]),
  ];
  for (let i = 0; i < 6; i++) { const a = i * 1.15 + 0.4, r = 0.2 + (i % 2) * 0.05; batang.push(warnai(new THREE.SphereGeometry(0.125, 7, 5).scale(1, 1.16, 1).translate(px + Math.cos(a) * r, py - 0.14 - (i % 3) * 0.07, Math.sin(a) * r), () => (i % 3 ? [0.82, 0.95, 0.36] : [1.1, 0.82, 0.36]))); }

  // tiga tingkat: pucuk muda tegak, tengah mendatar, bawah menjuntai
  const daun = [];
  for (const [jumlah, panjang, naik, turun, geser, terang] of [[4, 2.2, 1.2, 1.5, 0.3, 1.14], [7, 2.75, 0.72, 1.85, 0, 1], [6, 2.6, 0.12, 1.55, 0.45, 0.78]]) {
    for (let i = 0; i < jumlah; i++) {
      const g = pelepah(panjang * (0.94 + acak() * 0.12), naik + (acak() - 0.5) * 0.24, turun + (acak() - 0.5) * 0.3), corak = 0.94 + acak() * 0.12;
      g.rotateZ((acak() - 0.5) * 0.3).rotateY((i / jumlah) * PI * 2 + geser + (acak() - 0.5) * 0.2).translate(px + 0.04, py + 0.26 + naik * 0.1, 0);
      const n = g.attributes.normal; for (let k = 0; k < n.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(n, k); if (v.y < 0) v.negate(); v.y += 0.5; v.normalize(); n.setXYZ(k, v.x, v.y, v.z); }
      daun.push(warnai(g, (k) => { const t = Math.floor(k / 3) / 7, c = terang * corak * (0.6 + 0.33 * t); return [c * (1 + 0.1 * t), c, c * 0.9]; }));
    }
  }
  return { batang: gabungGeo(batang), daun: gabungGeo(daun), bahanBatang, bahanDaun: bahanDaun(alat, 'daunPalem', '#d3ddca', 0.05) };
}
