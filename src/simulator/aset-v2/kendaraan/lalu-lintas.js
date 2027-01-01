// Kendaraan warga yang muncul di jalan: pilihan warna dan modelnya.
// ujung = jarak dari tengah kendaraan ke lampu depan dan belakang (meter), untuk letak sorot lampunya.
import angkot from './angkot.js';
import motorWarga from './motor-warga.js';
import sedan from './sedan.js';
import suv from './suv.js';
import truk from './truk.js';

export const LALU_LINTAS = {
  mobil: { warna: ['#2e5b9c', '#bd3342', '#ebeef5', '#2f7a61', '#747e94', '#cf962e', '#232a3d', '#5d4b8a'], ujung: 2.3, buat: (alat, warna) => (Math.random() < 0.45 ? suv : sedan)(alat, { warna }) },
  angkot: { warna: ['#279b68', '#ef872c', '#2b9bc7', '#d8a629'], ujung: 2.1, buat: (alat, warna) => angkot(alat, { warna }) },
  truk: { warna: ['#d9513b', '#2b70ad', '#e8ae32', '#2f8274'], ujung: 3.4, buat: (alat, warna) => truk(alat, { warna }) },
  motor: { warna: ['#d93b49', '#2c6ead', '#29324f', '#e08b2c', '#2c8266'], ujung: 1, buat: (alat, warna) => motorWarga(alat, { warna }) },
};
