// ASET: motor matik warga. Warna jaket dan helmnya diacak. Ukuran sekitar 0,75 x 1,9 x 2,0 m, menghadap -z, roda menyentuh y = 0.
import { motorDasar } from './bagian/motor-dasar.js';

export default function motorWarga(alat, { warna = '#d8424f' } = {}) {
  const { Rakit, bayang, cat, pilih, sekali, std } = alat;
  const JAKET = sekali('jaketMotor', () => ['#c8683a', '#39506f', '#6d7a52', '#8a3d42', '#50545f', '#b08d4c'].map((c) => std(c, 0.85))), HELM = sekali('helmMotor', () => ['#262c3d', '#a83238', '#d9dbe0', '#2f5f8a'].map((c) => std(c, 0.2, 0.1)));
  const k = new Rakit(); motorDasar(alat, k); const g = k.jadi({ ...cat(warna), jaket: pilih(JAKET), helmWarga: pilih(HELM) });
  g.add(bayang(0.6, 2)); return g;
}
