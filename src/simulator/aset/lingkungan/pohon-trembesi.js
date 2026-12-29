// ASET: pohon trembesi, tajuknya lebar seperti payung. Tinggi sekitar 6,5 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import { bahanDaun, bahanKayu, dahan, tajuk, teksturDaun } from './bagian/daun.js';

export default function pohonTrembesi(alat) {
  const { PI, gabungGeo } = alat, bt = [dahan([[0, 0, 0], [0.05, 1.2, 0.03], [-0.04, 2.5, 0.02], [0.02, 3.3, 0]], 0.36, 0.22, 8)];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + 0.4, x = Math.cos(a), z = Math.sin(a), j = 1.5 + (i % 2) * 0.5; bt.push(dahan([[0, 2.7 + (i % 3) * 0.2, 0], [x * 0.55, 3.7, z * 0.55], [x * j, 4.7, z * j]], 0.15, 0.05, 5)); }
  const daun = tajuk(alat, [[0, 5.45, 0, 1.7, 0.95, 1.7], [1.55, 5.0, 0.5, 1.25, 0.72, 1.2], [-1.45, 5.05, 0.75, 1.2, 0.7, 1.2], [0.35, 5.0, -1.55, 1.25, 0.72, 1.2], [-0.95, 4.95, -1.2, 1.1, 0.65, 1.1]], { lembar: 21, ukuran: 1.55 });
  return { batang: gabungGeo(bt), daun, bahanBatang: bahanKayu(alat), bahanDaun: bahanDaun(alat, '#aab394', { map: teksturDaun(alat) }, 0.026) };
}
