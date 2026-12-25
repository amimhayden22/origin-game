import { bantu } from './tempo.js';

// Tombol yang ditahan lama di iPhone memunculkan menu "Salin". Sentuhannya dicegah di sini; pointerdown dan pointerup tetap jalan.
export function cegahTahan(node) {
  node.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); getSelection()?.removeAllRanges(); }, { passive: false });
  node.addEventListener('contextmenu', (e) => e.preventDefault());
}

const LAWAN = { left: 'right', right: 'left', up: 'down', down: 'up' };
// Tombol arah dan sirine. Biasa: aktif selama ditahan. "Sekali tekan": tekan sekali nyala, tekan lagi mati.
// Pembaca layar, tombol sakelar, dan Enter mengirim "click" tanpa sentuhan, jadi itu juga dilayani.
export function buatTahan(input) {
  return (node, arah) => {
    cegahTahan(node);
    const balik = () => { const i = input(); if (!i) return; const v = !i[arah]; if (v && LAWAN[arah]) i[LAWAN[arah]] = false; i[arah] = v; };
    const atur = (v) => { const i = input(); if (i) i[arah] = v; };
    node.addEventListener('pointerdown', (e) => { e.preventDefault(); if (bantu.sekali) balik(); else atur(true); });
    for (const n of ['pointerup', 'pointerleave', 'pointercancel']) node.addEventListener(n, () => { if (!bantu.sekali) atur(false); });
    let t = 0;
    node.addEventListener('click', (e) => { if (e.detail !== 0) return; if (bantu.sekali) return balik(); atur(true); clearTimeout(t); t = setTimeout(() => atur(false), 380); });
  };
}
