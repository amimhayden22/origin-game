// ASET: pohon palem. Tinggi sekitar 8 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import * as THREE from 'three';
import { bahanDaun, dahan, daunData } from './bagian/daun.js';

export default function pohonPalem(alat) {
  const { PI, acak, gabungGeo, bidang, kusam } = alat;
  const kulit = bidang(64, 256, (x, w, h) => {
    x.fillStyle = '#93826c'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { x.fillStyle = 'rgba(52,40,30,0.55)'; x.fillRect(0, y, w, 3); x.fillStyle = 'rgba(214,198,170,0.28)'; x.fillRect(0, y + 3, w, 3); }
    for (let i = 0; i < 160; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(50,38,28,0.2)' : 'rgba(205,190,164,0.16)'; x.fillRect(Math.random() * w, Math.random() * h, acak(1, 3), acak(4, 14)); }
  }); kulit.wrapS = kulit.wrapT = THREE.RepeatWrapping;
  const batang = gabungGeo([dahan([[0, 0, 0], [0.06, 1.8, 0], [0.28, 4, 0], [0.72, 6.2, 0], [0.98, 7.25, 0]], 0.2, 0.12, 8), new THREE.SphereGeometry(0.2, 8, 6).scale(1, 1.3, 1).translate(0.99, 7.3, 0)]);

  // pelepah: tulang di tengah dengan anak daun menyirip di kedua sisinya
  const gambar = daunData(128, 512, (x, w, h) => {
    for (let i = 0; i < 70; i++) { const t = i / 70, y = h - 8 - t * (h - 30), p = w * 0.5 * Math.sin(Math.pow(t, 0.6) * PI * 0.94 + 0.1) * acak(0.86, 1.02); for (const s of [-1, 1]) { const g = 96 + acak(-14, 34); x.fillStyle = `rgb(${(g * 0.66) | 0},${g | 0},${(g * 0.38) | 0})`; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + s * p * 0.55, y - 17, w / 2 + s * p, y - 26 - t * 8); x.quadraticCurveTo(w / 2 + s * p * 0.5, y - 4, w / 2, y + 7); x.fill(); } }
    x.strokeStyle = 'rgb(150,150,84)'; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 16); x.stroke();
  }, [82, 112, 50]);
  const dn = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * PI * 2 + acak(-0.12, 0.12), naik = i % 2 ? 0.95 : 0.42, pj = acak(2.3, 2.75), g = new THREE.PlaneGeometry(1, 1, 2, 6), p = g.attributes.position, n = g.attributes.normal, w = new Float32Array(p.count * 3);
    for (let v = 0; v < p.count; v++) { const s = p.getX(v) * 2, t = p.getY(v) + 0.5, lb = 0.46, jauh = pj * t * (1 - 0.12 * t); p.setXYZ(v, s * lb, naik * jauh - 1.15 * t * t * pj * 0.52 - Math.abs(s) * 0.13 * (0.4 + t), -jauh * 0.92); n.setXYZ(v, s * 0.35, 1, -0.3 * t); const c = 0.72 + 0.4 * t; w.set([c, c, c * 0.9], v * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(w, 3)); g.rotateY(a).translate(0.99, 7.35, 0); dn.push(g);
  }
  return { batang, daun: gabungGeo(dn), bahanBatang: kusam('#ffffff', { map: kulit }), bahanDaun: bahanDaun(alat, '#bcc4a2', { map: gambar }, 0.034) };
}
