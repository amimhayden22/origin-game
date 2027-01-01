// ASET (V3 · threejs-skills r188): pohon palem dengan batang melengkung utuh TubeGeometry, kulit ber-bumpMap NoColorSpace, & 13 pelepah menyirip.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. Pangkal batang di y = 0.
import * as THREE from 'three';
import { bahanDaun, cabangLengkung } from './bagian/daun.js';

export default function pohonPalem(alat) {
  const { PI, gabungGeo, bidang, sekali } = alat;
  const bahanBatang = sekali('bahanBatangPalemV3', () => {
    const kulitTex = bidang(128, 256, (x, w, h) => {
      x.fillStyle = '#756353'; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 11) {
        x.fillStyle = 'rgba(30,22,16,0.50)'; x.fillRect(0, y, w, 3);
        x.fillStyle = 'rgba(182,162,138,0.28)'; x.fillRect(0, y + 3, w, 2);
      }
      for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(42,32,24,0.22)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 12); }
    });
    kulitTex.wrapS = kulitTex.wrapT = THREE.RepeatWrapping;
    kulitTex.repeat.set(1, 3);

    // bumpMap cincin ruas batang palem (NoColorSpace per threejs-textures!)
    const bumpTex = bidang(64, 256, (x, w, h) => {
      x.fillStyle = '#707070'; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 11) {
        x.fillStyle = '#181818'; x.fillRect(0, y, w, 3);
        x.fillStyle = '#e0e0e0'; x.fillRect(0, y + 3, w, 3);
      }
    });
    bumpTex.colorSpace = THREE.NoColorSpace;
    bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(1, 3);

    return new THREE.MeshStandardMaterial({ color: '#ffffff', map: kulitTex, bumpMap: bumpTex, bumpScale: 0.06, roughness: 0.90, metalness: 0.0 });
  });

  const daunPalemTex = sekali('daunPalemTexV3', () => bidang(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.strokeStyle = '#62944a'; x.lineWidth = 6;
    x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 8); x.stroke();
    for (let i = 0; i < 28; i++) {
      const t = (i + 1) / 29, y = h * (1 - t * 0.94);
      const pj = Math.sin(t * PI) * (w * 0.46) * (1 - t * 0.14) + 10;
      const lebar = 5.2 + Math.sin(t * PI) * 3.4;
      for (const s of [-1, 1]) {
        x.fillStyle = i % 3 === 0 ? '#519250' : i % 2 === 0 ? '#3c7845' : '#2d623a';
        x.beginPath();
        x.moveTo(w / 2, y + 3);
        x.quadraticCurveTo(w / 2 + s * pj * 0.55, y - lebar * 0.72, w / 2 + s * pj, y - pj * 0.24);
        x.quadraticCurveTo(w / 2 + s * pj * 0.5, y + lebar * 0.52, w / 2, y - 2);
        x.closePath();
        x.fill();
      }
    }
  }));

  // batang melengkung utuh tanpa patahan ruas (CatmullRomCurve3 + TubeGeometry meruncing) + pangkal membengkak + buah palem
  const puncakX = 0.68, puncakY = 6.55;
  const btP = [
    new THREE.CylinderGeometry(0.20, 0.29, 0.58, 8).translate(0, 0.29, 0),
    cabangLengkung([[0, 0, 0], [0.06, 1.8, 0.02], [0.22, 3.6, -0.02], [0.46, 5.2, 0], [puncakX, puncakY, 0]], 0.22, 0.115, 14, 8),
    new THREE.CylinderGeometry(0.11, 0.14, 0.54, 8).translate(puncakX, puncakY + 0.16, 0),
  ];
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * PI * 2 + 0.4;
    btP.push(new THREE.SphereGeometry(0.105, 6, 5).translate(puncakX + Math.cos(ba) * 0.16, puncakY - 0.06, Math.sin(ba) * 0.16));
  }

  // 13 pelepah daun menyirip 3 tingkat berpenampang V
  const dnP = [];
  const tambahPelepah = (jumlah, panjang, lebar, miringX, lengkung, offsetA, naikY) => {
    for (let i = 0; i < jumlah; i++) {
      const a = (i / jumlah) * PI * 2 + offsetA;
      const pelepah = new THREE.PlaneGeometry(lebar, panjang, 2, 5);
      const pos = pelepah.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v), py = pos.getY(v) + panjang / 2, t = py / panjang;
        const lebarD = 0.35 + Math.sin(t * PI) * 0.72;
        const lipatV = -Math.abs(px) * 0.25 * Math.sin(t * PI);
        const turun = -t * t * lengkung;
        pos.setXYZ(v, px * lebarD, py * 0.52 + turun + lipatV, -py * 0.85);
      }
      pelepah.computeVertexNormals();
      pelepah.rotateX(miringX + (i % 2) * 0.08);
      pelepah.rotateY(a);
      pelepah.translate(puncakX, puncakY + naikY, 0);
      dnP.push(pelepah);
    }
  };
  tambahPelepah(3, 1.9, 0.72, 0.52, 0.55, 0.2, 0.32);
  tambahPelepah(6, 2.65, 0.96, 0.02, 1.18, 0.0, 0.24);
  tambahPelepah(4, 2.45, 0.90, -0.32, 1.38, 0.52, 0.14);

  return {
    batang: gabungGeo(btP),
    daun: gabungGeo(dnP),
    bahanBatang,
    bahanDaun: bahanDaun(alat, '#4c8852', { map: daunPalemTex, alphaTest: 0.34, side: THREE.DoubleSide }, 0.058),
  };
}
