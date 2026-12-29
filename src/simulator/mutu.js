// Preset grafik: Rendah untuk HP lemah, Sedang untuk HP, Tinggi untuk laptop. Mengatur kualitas cukup dari sini.
//   dpr, dprMin  = batas kerapatan piksel; turun sampai dprMin sendiri kalau perangkatnya kewalahan
//   bayangan     = ukuran peta bayangan matahari (0 = mati), jauh = sampai berapa meter di depan mobil bayangannya terlihat
//   lensa        = bloom, blur saat ngebut, dan pewarnaan akhir; msaa = penghalus tepi di gambar sebelum efek itu
//   cermin       = pantulan sungguhan di jalan basah, debu dan sorot kabut lampu ikut aturan yang sama
//   pohon, orang = bagian yang digambar (0..1), dekat = sampai berapa meter orang di trotoar digambar, catKilap = lapisan bening di cat mobil
export const MUTU = {
  rendah: { nama: 'Rendah', dpr: 1, dprMin: 0.7, bayangan: 0, jauh: 0, lensa: false, msaa: 0, cermin: false, pohon: 0.6, orang: 0.5, dekat: 40, semak: false, catKilap: false },
  sedang: { nama: 'Sedang', dpr: 1.5, dprMin: 0.85, bayangan: 1024, jauh: 36, lensa: false, msaa: 0, cermin: false, pohon: 1, orang: 1, dekat: 55, semak: true, catKilap: false },
  tinggi: { nama: 'Tinggi', dpr: 2, dprMin: 0.9, bayangan: 2048, jauh: 58, lensa: true, msaa: 4, cermin: true, pohon: 1, orang: 1, dekat: 85, semak: true, catKilap: true },
};
export const URUTAN = ['rendah', 'sedang', 'tinggi'];
// pilihan lama yang mungkin masih tersimpan di browser pemain
export const mutuSah = (v) => (v === 'lancar' ? 'sedang' : MUTU[v] ? v : null);
