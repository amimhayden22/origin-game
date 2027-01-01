# Origin Game

Kumpulan game jadul dan game baru yang langsung main di browser, dibuat dengan Vite, Svelte 5, dan Three.js.

**Game baru:** Simulator Pejabat Konoha (3D), Simulator Pejabat Konoha V2 (anime 2D), Menara Koperasi.
**Game jadul:** Ular Jadul, Bola Mantul, Bola Turun, Tembak Angkasa, Puzzle Geser.

## Menjalankan

```bash
npm install
npm run dev       # server lokal
npm run build     # hasil web di dist/, satu halaman per game
npm run build:artefak # satu berkas utuh di dist-artefak/, untuk artefak claude.ai
npm run preview   # lihat hasil build
npm run aset      # pratinjau tiap aset 3D simulator
npm run cek:aset  # periksa aset 3D simulator
```

## Isi folder

| Folder | Isi |
|---|---|
| `src/*.svelte` | Halaman dan tampilan tiap game |
| `src/lib/` | Aturan main dan mesin gambar |
| `src/simulator/aset/` | Semua aset Simulator Pejabat Konoha, satu file per aset. Panduan mengubahnya ada di [README-nya](src/simulator/aset/README.md) |
| `src/anime/` | Mesin gambar Simulator Pejabat Konoha V2 (Canvas 2D, semua digambar dengan kode). Aturan mainnya tetap `src/lib/totot.js`, dipakai bersama versi 3D |
| `src/assets/` | Gambar untuk halaman depan dan Menara Koperasi |
| `src/origin/` | Berkas Origin Design System |
| `.claude/skills/impeccable/` | Skill Impeccable (lisensinya ada di folder itu) |

## Alamat halaman

Tiap game punya halaman sendiri, contohnya `/simulator-pejabat-konoha/`. Alamat, judul, dan deskripsinya diatur di `src/lib/rute.js`. Tautan lama seperti `/#totot` otomatis diarahkan ke alamat barunya.

## Pengaturan

Di `src/config.js`:

- `TAUTAN_GIM`: alamat game kalau sudah online, dipakai tombol bagikan.
- `SEMBUNYI`: game yang disembunyikan dulu. Sekarang Kriket, Sudoku Mini, dan Simulator Pejabat Konoha V2 (versi anime).

## Hitungan pengunjung

`src/lib/hitung.js` menghitung pengunjung per hari, bulan, dan tahun, serta game yang dibuka. Angkanya dititipkan ke [Abacus](https://v2.jasoncameron.dev/abacus/) karena GitHub Pages ga bisa menyimpan data. Hitungan cuma jalan di domain aslinya, jadi server lokal ga ikut menambah angka.

## Deploy

Setiap merge ke `main` otomatis di-build dan dikirim ke GitHub Pages lewat `.github/workflows/deploy.yml`. Bisa juga dijalankan manual dari tab Actions. Sekali saja di awal: Settings, Pages, lalu pilih Source **GitHub Actions**.

## Riwayat versi

**1.1.0** (Desember 2026), Simulator Pejabat Konoha:

- Tombol **Dada** (keyboard: `W` atau panah bawah). Pejabat muncul dari atap K 1 dan menyapa warga, protesnya turun.
- Jangan keseringan. Tiap dada menaikkan rasa rawan, dan makin rawan makin besar peluang ada asasin di trotoar yang melempar telur, tomat, sandal, atau menembak pakai pistol air. Tekan tombolnya sekali lagi buat nunduk.
- Rapor mencatat jumlah dada dan berapa kali kena timpuk.
- Tombol bawah ga kepotong lagi di HP yang direbahkan.
