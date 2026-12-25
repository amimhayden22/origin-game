import { SITUS } from './rute.js';

// Hitungan pengunjung. GitHub Pages ga bisa menyimpan data, jadi angkanya dititipkan ke Abacus
// (penghitung gratis tanpa akun, balasannya JSON). Yang dikirim cuma "tambah satu", bukan data orangnya.
// Kalau nanti mau pindah tempat simpan, cukup ganti tambah() dan baca() di berkas ini.
const LAYANAN = 'https://abacus.jasoncameron.dev', RUANG = new URL(SITUS).hostname;
export const MULAI = '2026-12-25'; // hari pertama dihitung
const simpan = (gudang, k, v) => { try { if (v === undefined) return gudang().getItem(k); gudang().setItem(k, v); } catch { /* tidak apa-apa */ } return null; };
const lokal = () => localStorage, sesi = () => sessionStorage;
export const tanggal = (mundur = 0) => new Date(Date.now() - mundur * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });

// cuma jalan di web aslinya, dan menghormati permintaan "jangan lacak" dari browser
const boleh = () => location.hostname === RUANG && !navigator.webdriver && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1' && !simpan(lokal, 'jangan-hitung');
function tambah(nama) { fetch(`${LAYANAN}/hit/${RUANG}/${nama}`, { keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {}); }

export function catatHalaman(id, game) {
  if (!boleh()) return;
  // satu browser dihitung sekali per hari, sekali per bulan, dan sekali per tahun
  const kini = tanggal(), dulu = simpan(lokal, 'terakhir-mampir') || '';
  if (dulu !== kini) {
    simpan(lokal, 'terakhir-mampir', kini);
    tambah('hari-' + kini);
    if (dulu.slice(0, 7) !== kini.slice(0, 7)) tambah('bulan-' + kini.slice(0, 7));
    if (dulu.slice(0, 4) !== kini.slice(0, 4)) tambah('tahun-' + kini.slice(0, 4));
  }
  // satu game dihitung sekali per tab, jadi muat ulang ga menambah angka
  if (game && !simpan(sesi, 'main-' + id)) { simpan(sesi, 'main-' + id, '1'); tambah('game-' + id); }
}

// ---- untuk halaman analitik ----
export const janganHitungSaya = () => simpan(lokal, 'jangan-hitung', '1');
const tunggu = (ms) => new Promise((o) => setTimeout(o, ms));
// Batas layanan 30 permintaan per 10 detik, jadi dibaca per rombongan. Hasil: Map nama -> angka, null kalau gagal.
export async function baca(daftar, kabar, batal) {
  const hasil = new Map();
  for (let i = 0; i < daftar.length; i += 25) {
    if (i) await tunggu(10500);
    if (batal()) return;
    await Promise.all(daftar.slice(i, i + 25).map(async (n) => {
      try {
        const r = await fetch(`${LAYANAN}/get/${RUANG}/${n}`, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (r.status !== 404 && !r.ok) throw new Error(r.status);
        hasil.set(n, r.status === 404 ? 0 : (await r.json()).value); // 404 = belum pernah ada yang menghitung
      } catch { hasil.set(n, null); }
    }));
    if (!batal()) kabar(new Map(hasil));
  }
}
