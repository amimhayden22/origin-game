import { bantu } from './tempo.js';

const KUNCI = 'aksesGame';
const bawaan = { teks: 'biasa', kontras: false, tenang: matchMedia('(prefers-reduced-motion: reduce)').matches, sekali: false, santai: false };
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch { return {}; } };
export const akses = $state({ ...bawaan, ...baca() });

export function terapkan() {
  const d = document.documentElement.dataset;
  d.teks = akses.teks; d.kontras = akses.kontras ? 'tinggi' : 'biasa'; d.gerak = akses.tenang ? 'tenang' : 'biasa';
  bantu.tempo = akses.santai ? 0.7 : 1; bantu.sekali = akses.sekali; bantu.tenang = akses.tenang;
  try { localStorage.setItem(KUNCI, JSON.stringify(akses)); } catch { /* tidak apa-apa */ }
}
export function kembalikan() { Object.assign(akses, bawaan); }
export const bukaAkses = () => document.getElementById('akses')?.showModal();
terapkan();
