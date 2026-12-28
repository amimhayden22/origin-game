// ASET: pelataran di depan gedung.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import { lajur } from './bagian/lajur.js';

export default function pelataran(alat) {
  const { UKURAN: { BAHU }, kusam, tekstur } = alat;
  return { geo: lajur(alat, 12, 0.16, BAHU + 14.4, 0.05, 6, 6), bahan: kusam('#8f8b94', { map: tekstur('dinding', true, 1, 1, 2) }) };
}
