// Memuat mode 3D. Sinyal HP sering putus sebentar dan nama file 3D berganti tiap rilis,
// jadi kegagalan dicoba lagi dulu. Versi 2D hanya dipakai kalau browsernya tidak bisa 3D atau pemain memilihnya.
const tunggu = (ms) => new Promise((o) => setTimeout(o, ms));

export function bisa3d() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // cuma buat mengecek, langsung dilepas
    return !!gl;
  } catch { return false; }
}

// lapor(0..1) dipanggil tiap ada yang selesai diunduh, untuk layar muatnya
export async function muat3d(lapor = () => {}) {
  let m;
  try { m = await import('./totot3d.js'); } catch { await tunggu(700); m = await import('./totot3d.js'); }
  lapor(0.4); return { m, gambar: await m.muatTekstur((x) => lapor(0.4 + 0.6 * x)) };
}

// Halaman yang tersimpan bisa menunjuk file 3D versi lama yang sudah dihapus. Ambil halaman terbarunya, lalu muat ulang.
// Otomatis paling banyak sekali per menit supaya tidak berputar terus; paksa = pemain menekan "Coba lagi".
const KUNCI = 'muatUlang3d';
export async function segarkan(paksa = false) {
  try {
    if (!paksa && Date.now() - (+sessionStorage.getItem(KUNCI) || 0) < 60000) return false;
    const r = await Promise.race([fetch(location.pathname, { cache: 'reload' }), tunggu(6000)]);
    if (!r?.ok) return false;
    sessionStorage.setItem(KUNCI, String(Date.now()));
    location.reload(); return true;
  } catch { return false; }
}
