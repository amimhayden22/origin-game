// Gambar tekstur. Ganti file .webp-nya dengan nama yang sama, dan buat sekecil mungkin.
// Aspal, trotoar, rumput, dinding, dan kulit kayu harus persegi dan bisa diulang tanpa sambungan. Daun dan buah sawit berlatar transparan.
import aspal from './aspal-v2.webp';
import data from './aspal_data-v2.webp';
import buahSawit from './buah_sawit.webp';
import daunAngsana from './daun_angsana.webp';
import daunPalem from './daun_palem.webp';
import daunTrembesi from './daun_trembesi.webp';
import dinding from './dinding-v2.webp';
import kulitKayu from './kulit_kayu.webp';
import rumput from './rumput-v2.webp';
import trotoar from './trotoar-v2.webp';

// Gambar tanpa -v2 adalah versi asli (V1). Masih disimpan untuk dibandingkan di aset.html#tekstur, tapi tidak ikut ke dalam game.
// data = pasangan aspal.webp untuk efek basah (bukan gambar warna), jadi harus diganti bersamaan.
// daun* dan kulitKayu dibuat dengan generator gambar AI khusus untuk game ini. buahSawit = 8 tandan (4 x 2 kotak) untuk truk-sawit.js.
export const TEKSTUR = { aspal, data, trotoar, rumput, dinding, daunTrembesi, daunAngsana, daunPalem, kulitKayu, buahSawit };
