# Aset Simulator Pejabat Konoha

Setiap benda di dalam game punya file sendiri di folder ini. Mengubah satu aset cukup mengubah satu file, tanpa menyentuh aturan main atau mesin gambarnya.

Panduan ini ditulis untuk siapa pun yang mengerjakan asetnya, termasuk agen AI.

## Mulai dari sini

```bash
npm install
npm run aset                    # pratinjau tiap aset di browser, memuat ulang sendiri saat filenya diubah
npm run cek:aset                # periksa semua aset
npm run cek:aset -- sedan truk  # periksa beberapa saja
npm run dev                     # main game-nya: /simulator-pejabat-konoha/
```

1. Buka file asetnya. Komentar di baris paling atas menjelaskan ukuran, arah hadap, dan bagian yang wajib ada.
2. Ubah bentuk, warna, atau tulisannya. Lihat hasilnya di `npm run aset`, tekan **Gerakkan** untuk memastikan sendinya berputar di tempat yang benar.
3. Jalankan `npm run cek:aset` sampai lolos, lalu `npm run build`.
4. Mainkan sekali. Aset yang bagus di pratinjau bisa terlalu kecil atau terlalu gelap saat dilihat dari belakang mobil.

## Daftar file

| Folder | Isi |
|---|---|
| `kendaraan/` | `mobil-pejabat` (K 1), `mobil-patwal`, `motor-patwal`, `sedan`, `suv`, `angkot`, `truk`, `motor-warga`. `lalu-lintas.js` mengatur pilihan warnanya. |
| `orang/` | `pejabat` (akhir permainan), `pejabat-atap` (dada dari atap), `asasin`, `warga`, `pejalan-kaki`, `poster`. `orang.js` adalah tubuh dasarnya: kepala dan muka, badan, siku, lutut, dan jas pejabat. |
| `barang/` | `petir` (energi), `telur`, `tomat`, `sandal`, `air`, `pistol-air`. `warna.js` mengatur warna percikannya. |
| `lingkungan/` | `langit`, `gedung`, `pohon-trembesi`, `pohon-angsana`, `pohon-palem`, `trotoar`, `kerb`, `rumput` (tanah dan rumpunnya), `daun-gugur`, `burung`, `pelataran`, `semak`, `lampu-jalan`, `papan-jalan`, `perabot-jalan` (tiang listrik, umbul-umbul, bangku, patok) |
| `tekstur/` | Gambar aspal, trotoar, rumput, dan dinding. Aspal 1024 px, lainnya 512 px, persegi, dan harus menyambung kalau diulang. |
| `suara/` | Sirine dan latar jalan. WAV mono 16 kHz, 3 sampai 5 detik, harus menyambung kalau diulang. |

Folder `bagian/` berisi potongan yang dipakai beberapa aset sekaligus. Mengubahnya berarti mengubah semua pemakainya. Kalau cuma mau mengubah satu, pindahkan bentuknya ke file aset itu.

`index.js` adalah satu-satunya pintu ke mesin game. Untuk menukar aset dengan file baru, ganti alamatnya di situ.

## Aturan bentuk

- **Satuan meter.** 1 kotak di pratinjau = 1 meter.
- **Menghadap `-z`.** Kanan = `+x`, atas = `+y`.
- **Titik nol di tengah bawah.** Roda dan telapak kaki menyentuh `y = 0`. Barang yang dilempar titik nolnya di tengah benda.
- **Ukuran luar jangan berubah lebih dari 25%.** Tabrakan dihitung terpisah di `src/lib/totot.js`, jadi mobil yang tiba-tiba lebih lebar akan terlihat menembus mobil lain.
- **Bagian wajib harus tetap ada**, dengan nama yang sama. Mesin game memutarnya untuk berjalan, menekuk lutut, melambai, membuka pintu, dan membuka atap. Titik putar tiap Group harus di sendinya.
- **Setiap aset mengembalikan objek baru** tiap kali dipanggil. Yang boleh dipakai bersama hanya bentuk dan bahan, lewat `sekali`.

## Supaya tetap lancar di HP

- Patuhi batas segitiga dan jumlah mesh di `src/simulator/periksa.js`. Kalau memang perlu dinaikkan, coba dulu di HP kelas menengah.
- Gabungkan bagian yang tidak bergerak sendiri dengan `Rakit` atau `padatkan`. Satu mesh lebih ringan daripada sepuluh mesh kecil.
- Pakai bahan yang sudah ada di `alat.B`. Jangan menambah lampu (`PointLight`, `SpotLight`) atau bayangan sendiri di dalam aset.
- Pohon, semak, dan lampu jalan digambar puluhan sekaligus, jadi satu segitiga di situ dikalikan banyak. Tajuknya dibuat dari lembar bergambar daun (`tajuk` di `bagian/daun.js`), bukan bola padat.
- Benda kecil yang banyak (rumpun rumput, daun gugur, burung) dibuat satu saja di file asetnya, lalu disebar mesin game sekali gambar (InstancedMesh). Jangan menyalin bentuknya puluhan kali di dalam aset.
- Preset grafik Rendah, Sedang, dan Tinggi diatur di `src/simulator/mutu.js`. Aset harus tetap enak dilihat di Rendah, yang tidak punya bayangan, permukaan timbul, dan efek kamera.

## Supaya lampunya berpendar

Hanya benda yang menyala yang berpendar: lampu dari `B` (lampu mobil dan strobo), kepala `lampu-jalan`, jendela gedung yang menyala, matahari, dan bulan. Cat putih atau awan tidak ikut berpendar. Lampu baru cukup memakai bahan lampu di `B` supaya ikut.

## Isi `alat`

Setiap aset menerima `alat` sebagai parameter pertama. Kodenya ada di `src/simulator/alat.js`. Three.js dipanggil langsung di file asetnya dengan `import * as THREE from 'three'`, jangan lewat variabel lain, supaya bagian yang tidak dipakai tidak ikut terkirim ke pemain.

| Nama | Kegunaan |
|---|---|
| `PI` | Angka pi |
| `new Rakit()` | Mengumpulkan bentuk per bahan: `.tambah(bahan, geometri, x, y, z, rx, ry, rz)`, `.kotak(bahan, lebar, tinggi, panjang, x, y, z)`, `.bulat(...)` untuk kotak bersudut bulat, `.ruas(bahan, a, b, r1, r2)` untuk lengan dan kaki, `.pipa(bahan, titik, r)`, `.roda(...)`, `.profil(...)`, lalu `.jadi(B)` |
| `mobilHalus(rakit, ukuran)` | Bodi mobil melengkung. Hasilnya punya `bodi.tempel(sisi, ...)` untuk lampu, lis, dan livery |
| `B`, `cat(warna)` | Bahan siap pakai (kaca, krom, ban, lampu, dan lainnya). `cat` menambah warna bodi |
| `std(warna, kasar, logam)` | Bahan biasa. `kusam(...)` untuk daun dan kayu. `nyala(warna)` untuk benda yang menyala |
| `permukaan(warna, { map, kuat, kasar })` | Bahan tanah, batu, dan beton: timbul dan kilapnya dihitung dari gambar `map`, bagian gelap dianggap cekung. `kuat` = seberapa timbul, `kasar` = [bagian gelap, bagian terang] |
| `timbul(gambar, { kuat, kasar })` | Peta timbulnya saja, untuk dipasang sendiri sebagai `normalMap` |
| `tulisan(teks, w, h, latar, warna, font, bingkai)` | Bahan berisi tulisan, untuk pelat, papan, dan bak truk |
| `padatkan(group)` | Menggabungkan semua mesh di dalam Group menjadi satu |
| `bayang(lebar, panjang)`, `pijar(warna, ukuran)` | Bayangan di aspal dan pendar cahaya |
| `tekstur(nama, warna, ulangX, ulangY)` | Gambar dari folder `tekstur/` |
| `sekali(kunci, buat)` | Membuat sesuatu satu kali lalu memakainya bersama. Kuncinya harus unik |
| `acak(a, b)`, `pilih(daftar)` | Angka acak dan pilihan acak |

## Isi yang boleh dan tidak

- Semua orang, instansi, dan pelat nomor di game ini fiktif. Jangan meniru wajah, nama, atau pelat pejabat sungguhan, dan jangan memakai logo merek atau lambang instansi asli.
- Asasin tetap lucu: melempar makanan dan sandal, atau memakai pistol air. Jangan diganti senjata sungguhan.
- Tulisan di papan, truk, dan poster memakai bahasa Indonesia yang santai dan tidak kasar.
- Jangan memasukkan gambar, suara, atau model yang tidak jelas izinnya. Repo ini publik.

## Yang jangan diubah saat mengerjakan aset

`src/lib/totot.js` (aturan main), `src/lib/totot3d.js` (gerak dan kamera), `src/lib/hari3d.js` (warna dan cahaya siang, senja, malam), dan `src/lib/efek3d.js` (hujan, jalan basah, efek kamera). Kalau asetnya butuh gerakan baru, itu pekerjaan terpisah.
