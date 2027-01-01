// ASET (V4): semak di jalur hijau, di antara pohon. Tinggi sekitar 1 m, lebar 1,8 m. Gambar daunnya sama dengan pohon angsana.
// Wajib dikembalikan: { daun, bahanDaun }. daun satu geometri gabungan, karena digambar puluhan sekaligus (InstancedMesh).
import { bahanDaun, tajuk } from './bagian/daun.js';

export default function semak(alat) {
  const daun = tajuk([[0.22, 0.42, 0, 0.62, 0.36, 0.52, 13], [-0.45, 0.36, 0.05, 0.48, 0.31, 0.44, 11]], { benih: 33, kartu: 0.62, inti: 0 });
  return { daun, bahanDaun: bahanDaun(alat, 'daunAngsana', '#dfe6d2', 0) };
}
