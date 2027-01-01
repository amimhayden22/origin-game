// ASET (V4): trotoar tempat orang berjalan, 3,4 m di luar kerb. Teksturnya aset/tekstur/trotoar-v2.webp, sudah termasuk jalur pemandu
// kuning dan lis tepinya, jadi tidak perlu ditambah bentuk lagi.
// Wajib dikembalikan: { geo, bahan }. geo sudah berisi sisi kiri dan kanan, sepanjang satu potongan jalan (UKURAN.POTONG = 60 m), dan harus menyambung
// rapi di ujung-ujungnya. Mesin game mengulangnya sepanjang jalan.
import { lajur } from './bagian/lajur.js';

export default function trotoar(alat) {
  const { UKURAN: { BAHU }, mutu, permukaan, tekstur } = alat;
  return { geo: lajur(alat, 3.4, 0.22, BAHU + 1.7, 0.05, 3.4, 60 / 18), bahan: permukaan('#c4c5cc', { map: tekstur('trotoar', true, 1, 1, mutu === 'tinggi' ? 8 : 4), kuat: 2.6, kasar: [0.98, 0.62] }) };
}
