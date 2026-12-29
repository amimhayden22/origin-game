// ASET: pohon angsana, tajuknya membulat dan lebih tinggi. Tinggi sekitar 7,8 m.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. batang dan daun masing-masing satu geometri gabungan, karena pohonnya
// digambar puluhan sekaligus (InstancedMesh). Pangkal batang di y = 0. Jaga jumlah segitiganya tetap kecil.
import { bahanDaun, bahanKayu, dahan, tajuk, teksturDaun } from './bagian/daun.js';

export default function pohonAngsana(alat) {
  const { PI, gabungGeo } = alat, bt = [dahan([[0, 0, 0], [-0.06, 1.4, 0.02], [0.05, 2.9, -0.03], [0, 4.4, 0]], 0.27, 0.15, 8)];
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + 0.2, x = Math.cos(a), z = Math.sin(a), y = 3 + (i % 2) * 0.5; bt.push(dahan([[0, y, 0], [x * 0.4, y + 0.9, z * 0.4], [x * 0.95, y + 1.9, z * 0.95]], 0.11, 0.04, 5)); }
  const daun = tajuk(alat, [[0, 6.6, 0, 1.25, 1.0, 1.25], [0.85, 5.6, 0.35, 1.1, 0.95, 1.1], [-0.8, 5.7, 0.45, 1.1, 0.95, 1.05], [0.05, 5.5, -0.9, 1.1, 0.95, 1.05]], { lembar: 23, ukuran: 1.4 });
  return { batang: gabungGeo(bt), daun, bahanBatang: bahanKayu(alat), bahanDaun: bahanDaun(alat, '#b9c09a', { map: teksturDaun(alat) }, 0.030) };
}
