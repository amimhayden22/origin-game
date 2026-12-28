// ASET: motor warga. Ukuran sekitar 0,75 x 1,9 x 2,0 m, menghadap -z, roda menyentuh y = 0.
import { motorDasar } from './bagian/motor-dasar.js';

export default function motorWarga(alat, { warna = '#d8424f' } = {}) {
  const { Rakit, bayang, cat } = alat;
  const k = new Rakit(); motorDasar(alat, k); const g = k.jadi(cat(warna));
  g.add(bayang(0.6, 2)); return g;
}
