// Preset grafik: Rendah untuk HP lemah, Sedang untuk HP, Tinggi untuk laptop. Mengatur kualitas cukup dari sini.
//   dpr, dprMin  = batas kerapatan piksel; turun sampai dprMin sendiri kalau perangkatnya kewalahan
//   bayangan     = ukuran peta bayangan matahari (0 = mati), jauh = sampai berapa meter di depan mobil bayangannya terlihat
//   lensa        = efek kamera: bloom lampu, berkas cahaya, blur saat ngebut, dan color grading. null = mati.
//                  mulai = bloom dihitung dari 1/mulai resolusi, tingkat = banyak lapis pendarnya, sinar = contoh per berkas, blur = contoh blur ngebut
//   msaa         = penghalus tepi di gambar sebelum efek itu
//   cermin       = pantulan cermin sungguhan di genangan dan jalan basah, plus debu yang melayang. Tanpa ini genangan cuma memantulkan langit
//   genangan     = genangan kecil di aspal kering, kabut = berkas di sela pohon dan sorot lampu malam
//   pohon, orang = bagian yang digambar (0..1), dekat = sampai berapa meter orang di trotoar digambar, catKilap = lapisan bening di cat mobil
export const MUTU = {
  rendah: { nama: 'Rendah', dpr: 1, dprMin: 0.7, bayangan: 0, jauh: 0, lensa: null, msaa: 0, cermin: false, genangan: 0, kabut: false, pohon: 0.6, orang: 0.5, dekat: 40, semak: false, catKilap: false },
  sedang: { nama: 'Sedang', dpr: 1.5, dprMin: 0.85, bayangan: 1024, jauh: 36, lensa: { mulai: 4, tingkat: 4, sinar: 16, blur: 5 }, msaa: 2, cermin: false, genangan: 1, kabut: true, pohon: 1, orang: 1, dekat: 55, semak: true, catKilap: false },
  tinggi: { nama: 'Tinggi', dpr: 2, dprMin: 0.9, bayangan: 2048, jauh: 58, lensa: { mulai: 2, tingkat: 5, sinar: 28, blur: 9 }, msaa: 4, cermin: true, genangan: 1, kabut: true, pohon: 1, orang: 1, dekat: 85, semak: true, catKilap: true },
};
export const URUTAN = ['rendah', 'sedang', 'tinggi'];
// pilihan lama yang mungkin masih tersimpan di browser pemain
export const mutuSah = (v) => (v === 'lancar' ? 'sedang' : MUTU[v] ? v : null);
