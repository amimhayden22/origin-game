// Kendaraan warga yang muncul di jalan: pilihan warna dan modelnya.
// ujung = jarak dari tengah kendaraan ke lampu depan dan belakang (meter), untuk letak sorot lampunya.
import angkot from './angkot.js';
import motorWarga from './motor-warga.js';
import sedan from './sedan.js';
import suv from './suv.js';
import truk from './truk.js';

export const LALU_LINTAS = {
  mobil: { warna: ['#345b96', '#b83845', '#e4e8f2', '#3c7a62', '#70798f', '#c99330', '#242b3d'], ujung: 2.3, buat: (alat, warna) => (Math.random() < 0.45 ? suv : sedan)(alat, { warna }) },
  angkot: { warna: ['#2f9e6b', '#ef8b32', '#3aa0c9'], ujung: 2.1, buat: (alat, warna) => angkot(alat, { warna }) },
  truk: { warna: ['#d9553f', '#3274ae', '#e8b33a'], ujung: 3.4, buat: (alat, warna) => truk(alat, { warna }) },
  motor: { warna: ['#d8424f', '#3274ae', '#2b3350'], ujung: 1, buat: (alat, warna) => motorWarga(alat, { warna }) },
};
