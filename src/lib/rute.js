// Alamat, judul, dan deskripsi tiap halaman. Dipakai di browser dan saat build (vite.config.js).
export const SITUS = 'https://game.theoriginproject.id';
export const RUTE = {
  menu: { jalur: '', judul: 'Origin Game: jadul dan 3D', ket: 'Kumpulan game jadul dan game 3D. Gratis, ga usah daftar, langsung main di HP atau laptop.' },
  totot: { jalur: 'simulator-pejabat-konoha', judul: 'Simulator Pejabat Konoha', ket: 'Game 3D ngawal mobil K 1 ke Balai Warga. Mau pakai tot tot atau ikut antre? Warga nilai semuanya.' },
  totot2: { jalur: 'simulator-pejabat-konoha-v2', judul: 'Simulator Pejabat Konoha V2', ket: 'Versi anime 2D: kawal mobil K 1 ke Balai Warga, dari siang cerah sampai malam berbintang.' },
  menara: { jalur: 'menara-koperasi', judul: 'Menara Koperasi', ket: 'Tumpuk gedung koperasi setinggi mungkin, dari kota sampai luar angkasa.' },
  ular: { jalur: 'ular-jadul', judul: 'Ular Jadul', ket: 'Makan, tambah panjang, jangan nabrak badan sendiri.' },
  bola: { jalur: 'bola-mantul', judul: 'Bola Mantul', ket: 'Gelindingin bola merah, sikat semua cincin, awas duri.' },
  gulir: { jalur: 'bola-turun', judul: 'Bola Turun', ket: 'Turun terus sebelum atapnya nyampe duluan.' },
  angkasa: { jalur: 'tembak-angkasa', judul: 'Tembak Angkasa', ket: 'Satu pesawat kecil lawan gelombang musuh dan bosnya.' },
  puzzle: { jalur: 'puzzle-geser', judul: 'Puzzle Geser', ket: 'Geser keping sampai utuh. Bisa pakai foto sendiri.' },
  kriket: { jalur: 'kriket', judul: 'Kriket', ket: 'Pukul bolanya, kumpulin lari.' },
  sudoku: { jalur: 'sudoku-mini', judul: 'Sudoku Mini', ket: 'Sudoku ukuran kecil buat istirahat sebentar.' },
  cara: { jalur: 'cara-bermain', judul: 'Cara Bermain', ket: 'Cara main semua game dan pengaturan aksesibilitasnya.' },
  privasi: { jalur: 'kebijakan-privasi', judul: 'Kebijakan Privasi', ket: 'Kebijakan privasi Origin Game.' },
  syarat: { jalur: 'syarat-penggunaan', judul: 'Syarat Penggunaan', ket: 'Syarat penggunaan Origin Game.' },
  analitik: { jalur: 'analitik', judul: 'Analitik', ket: 'Ringkasan kunjungan Origin Game.' },
};
// Gambar saat tautan dibagikan. Halaman tanpa gambar sendiri memakai gambar halaman depan.
const BERGAMBAR = ['totot', 'totot2', 'menara', 'ular', 'bola', 'gulir', 'angkasa', 'puzzle'];
export const gambarOg = (id) => `${SITUS}/og/${BERGAMBAR.includes(id) ? RUTE[id].jalur : 'game-origin'}.jpg`;
// Halaman yang ga dipajang di menu dan diminta ga masuk mesin pencari
export const TERSEMBUNYI = ['analitik'];
export const judulPenuh = (id) => (id === 'menu' ? RUTE.menu.judul : `${RUTE[id].judul} | Origin Game`);
