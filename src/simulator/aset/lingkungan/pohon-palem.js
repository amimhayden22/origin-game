// ASET: pohon palem. Tinggi sekitar 8 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import * as THREE from 'three';
import { bahanDaun } from './bagian/daun.js';

export default function pohonPalem(alat) {
  const { PI, gabungGeo, bidang, kusam } = alat;
  const kulitPalemTex = bidang(128, 256, (x, w, h) => {
    x.fillStyle = '#6c5a4a'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      x.fillStyle = 'rgba(30,22,16,0.42)'; x.fillRect(0, y, w, 3);
      x.fillStyle = 'rgba(165,145,120,0.18)'; x.fillRect(0, y + 3, w, 2);
    }
  });
  kulitPalemTex.wrapS = kulitPalemTex.wrapT = THREE.RepeatWrapping;

  const btP = [];
  for (let s = 0; s < 5; s++) {
    const seg = new THREE.CylinderGeometry(0.16 - s * 0.015, 0.19 - s * 0.015, 1.52, 7);
    seg.rotateZ(-s * 0.063);
    seg.translate(s * s * 0.045, 0.75 + s * 1.42, 0);
    btP.push(seg);
  }
  const dnP = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2;
    const pelepah = new THREE.PlaneGeometry(0.75, 2.6, 2, 5);
    const pos = pelepah.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v), py = pos.getY(v) + 1.3;
      const t = py / 2.6;
      const lebarD = Math.sin(t * PI) * (1.0 - t * 0.25);
      const lengkung = -t * t * 1.15;
      pos.setXYZ(v, px * lebarD, py * 0.55 + lengkung, -py * 0.85);
    }
    pelepah.computeVertexNormals();
    pelepah.rotateX(-0.2 + (i % 2) * 0.22);
    pelepah.rotateY(a);
    pelepah.translate(0.72, 7.1, 0);
    dnP.push(pelepah);
  }

  return { batang: gabungGeo(btP), daun: gabungGeo(dnP), bahanBatang: kusam('#ffffff', { map: kulitPalemTex }), bahanDaun: bahanDaun(alat, '#3c7247', { side: THREE.DoubleSide }, 0.058) };
}
