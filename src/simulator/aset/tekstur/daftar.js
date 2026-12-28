// Gambar tekstur. Ganti file .webp-nya dengan nama yang sama. Harus persegi, bisa diulang tanpa sambungan, dan sekecil mungkin.
import aspal from './aspal.webp';
import data from './aspal_data.webp';
import dinding from './dinding.webp';
import rumput from './rumput.webp';
import trotoar from './trotoar.webp';

// data = pasangan aspal.webp untuk efek basah (bukan gambar warna), jadi harus diganti bersamaan.
export const TEKSTUR = { aspal, data, trotoar, rumput, dinding };
