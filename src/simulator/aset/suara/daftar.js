// Rekaman suara. Ganti file .wav-nya dengan nama yang sama.
// File tanpa -v2 adalah versi asli (V1). Masih disimpan untuk dibandingkan di aset.html#suara, tapi tidak ikut ke dalam game.
import latar from './latar-sirine-v2.wav';
import sirine from './sirine-totot-v2.wav';

// sirine = "tot tot" saat tombol ditahan, latar = suara jalan di belakangnya. Keduanya diputar berulang tanpa putus.
export const SUARA = { sirine, latar };
