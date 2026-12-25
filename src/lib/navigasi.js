import { SEMBUNYI } from '../config.js';
import { RUTE, judulPenuh } from './rute.js';

// Web: tiap halaman punya alamat sendiri, contoh /simulator-pejabat-konoha/.
// Artefak claude.ai cuma satu berkas, jadi di sana alamatnya tetap di belakang tanda #.
const ARTEFAK = import.meta.env.MODE === 'artefak', DASAR = import.meta.env.BASE_URL;
const cari = (nama) => Object.keys(RUTE).find((id) => id !== 'menu' && !SEMBUNYI.includes(id) && (RUTE[id].jalur === nama || id === nama));

export const alamat = (id) => (ARTEFAK ? '#' + RUTE[id].jalur : DASAR + (id === 'menu' ? '' : RUTE[id].jalur + '/'));
export function bacaHalaman() {
  const lama = cari(location.hash.slice(1)); // tautan lama seperti /#totot tetap sampai ke tempatnya
  if (ARTEFAK) return lama || 'menu';
  if (lama) { history.replaceState(null, '', alamat(lama)); return lama; }
  return cari(location.pathname.slice(DASAR.length).replace(/(index\.html)?\/?$/, '')) || 'menu';
}
export function pindahAlamat(id) {
  try { if (ARTEFAK) history.replaceState(null, '', id === 'menu' ? location.pathname : alamat(id)); else if (location.pathname !== alamat(id)) history.pushState(null, '', alamat(id)); } catch { /* tidak apa-apa */ }
}
export const pasangJudul = (id) => { document.title = judulPenuh(id); };
