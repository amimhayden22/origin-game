// ASET: pohon palem. Tinggi sekitar 8 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import * as THREE from 'three';
import { bahanDaun } from './bagian/daun.js';

export default function pohonPalem(alat) {
  const { PI, gabungGeo, bidang, kusam, sekali } = alat;
  const kulitPalemTex = sekali('kulitPalemTex', () => {
    const t = bidang(128, 256, (x, w, h) => {
      x.fillStyle = '#736151'; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 11) {
        x.fillStyle = 'rgba(32,23,17,0.48)'; x.fillRect(0, y, w, 3);
        x.fillStyle = 'rgba(176,156,132,0.24)'; x.fillRect(0, y + 3, w, 2);
      }
      for (let i = 0; i < 160; i++) {
        x.fillStyle = 'rgba(42,32,24,0.2)';
        x.fillRect(Math.random() * w, Math.random() * h, 2, 12);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });

  // Tekstur pelepah daun palem menyirip (pinnate) dengan lidi tengah dan helaian runcing
  const daunPalemTex = sekali('daunPalemTex', () => bidang(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    // tulang pelepah utama
    x.strokeStyle = '#5e8f48'; x.lineWidth = 6;
    x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 8); x.stroke();
    // 26 pasang anak daun menyirip
    for (let i = 0; i < 26; i++) {
      const t = (i + 1) / 27;
      const y = h * (1 - t * 0.94);
      const pj = Math.sin(t * PI) * (w * 0.45) * (1 - t * 0.16) + 10;
      const lebar = 5.5 + Math.sin(t * PI) * 3.5;
      for (const s of [-1, 1]) {
        x.fillStyle = i % 3 === 0 ? '#4d8c4d' : i % 2 === 0 ? '#3a7543' : '#2e623a';
        x.beginPath();
        x.moveTo(w / 2, y + 3);
        x.quadraticCurveTo(w / 2 + s * pj * 0.55, y - lebar * 0.7, w / 2 + s * pj, y - pj * 0.24);
        x.quadraticCurveTo(w / 2 + s * pj * 0.5, y + lebar * 0.55, w / 2, y - 2);
        x.closePath();
        x.fill();
      }
    }
  }));

  // pangkal batang membengkak di y = 0 + batang melengkung anggun 6 ruas + tandan buah kecil di puncak
  const btP = [new THREE.CylinderGeometry(0.195, 0.28, 0.65, 8).translate(0, 0.325, 0)];
  let cx = 0, cy = 0.60;
  for (let s = 0; s < 6; s++) {
    const miring = -s * 0.046, panjang = 1.00;
    const rAtas = 0.165 - s * 0.011, rBawah = 0.18 - s * 0.011;
    const seg = new THREE.CylinderGeometry(rAtas, rBawah, panjang + 0.08, 8);
    seg.translate(0, panjang / 2, 0);
    seg.rotateZ(miring);
    seg.translate(cx, cy, 0);
    btP.push(seg);
    cx += -Math.sin(miring) * panjang;
    cy += Math.cos(miring) * panjang;
  }
  // pelepah pangkal tajuk (crownshaft) & 4 butir buah palem di bawah mahkota
  btP.push(new THREE.CylinderGeometry(0.115, 0.145, 0.52, 8).translate(cx, cy + 0.16, 0));
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * PI * 2 + 0.4;
    btP.push(new THREE.SphereGeometry(0.105, 6, 5).translate(cx + Math.cos(ba) * 0.16, cy - 0.08, Math.sin(ba) * 0.16));
  }

  // 13 pelepah daun dalam 3 tingkat: pucuk tegak, tingkat tengah melengkung lebar, dan pelepah bawah sedikit menjuntai
  const dnP = [];
  const tambahPelepah = (jumlah, panjang, lebar, miringX, lengkung, offsetA, naikY) => {
    for (let i = 0; i < jumlah; i++) {
      const a = (i / jumlah) * PI * 2 + offsetA;
      const pelepah = new THREE.PlaneGeometry(lebar, panjang, 2, 5);
      const pos = pelepah.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v), py = pos.getY(v) + panjang / 2;
        const t = py / panjang;
        const lebarD = 0.35 + Math.sin(t * PI) * 0.72;
        const lipatV = -Math.abs(px) * 0.24 * Math.sin(t * PI); // penampang V agar pelepah tampak bervolume
        const turun = -t * t * lengkung;
        pos.setXYZ(v, px * lebarD, py * 0.52 + turun + lipatV, -py * 0.85);
      }
      pelepah.computeVertexNormals();
      pelepah.rotateX(miringX + (i % 2) * 0.08);
      pelepah.rotateY(a);
      pelepah.translate(cx, cy + naikY, 0);
      dnP.push(pelepah);
    }
  };
  tambahPelepah(3, 1.9, 0.72, 0.52, 0.55, 0.2, 0.32); // pucuk muda mengarah ke atas
  tambahPelepah(6, 2.65, 0.96, 0.02, 1.18, 0.0, 0.24); // tajuk utama
  tambahPelepah(4, 2.45, 0.90, -0.32, 1.38, 0.52, 0.14); // pelepah bawah menjuntai

  return {
    batang: gabungGeo(btP),
    daun: gabungGeo(dnP),
    bahanBatang: kusam('#ffffff', { map: kulitPalemTex }),
    bahanDaun: bahanDaun(alat, '#4a8550', { map: daunPalemTex, alphaTest: 0.34, side: THREE.DoubleSide }, 0.058),
  };
}
