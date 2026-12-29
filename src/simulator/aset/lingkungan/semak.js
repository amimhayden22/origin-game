// ASET: semak dan bunga di jalur hijau, di antara pohon. Tinggi sekitar 1 m, lebar 1,8 m.
// Wajib dikembalikan: { daun, bahanDaun }. daun satu geometri gabungan, karena digambar puluhan sekaligus (InstancedMesh).
import { bahanDaun, tajuk, teksturDaun } from './bagian/daun.js';

export default function semak(alat) {
  const daun = tajuk(alat, [[0.22, 0.36, 0, 0.6, 0.36, 0.5], [-0.45, 0.32, 0.05, 0.46, 0.32, 0.42]], { lembar: 15, ukuran: 0.68, isi: 0.62 });
  return { daun, bahanDaun: bahanDaun(alat, '#b4bd97', { map: teksturDaun(alat) }, 0) };
}
