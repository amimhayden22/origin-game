// Ular kecil yang jalan sendiri di layar LCD hero. Cuma hiasan; game aslinya ada di ular.js.
import { bantu } from './tempo.js';
export function ularDemo(cv) {
  const K = 8, W = 26, T = 17, x = cv.getContext('2d'); cv.width = W * K; cv.height = T * K;
  const G = '#1b2a14', L = '#9bb866'; let ular = [], arah = [1, 0], makan = [18, 8], raf = 0, lalu = 0;
  const ulang = () => { ular = Array.from({ length: 6 }, (_, i) => [9 - i, 8]); arah = [1, 0]; };
  const kena = (a, b) => a < 1 || b < 1 || a >= W - 1 || b >= T - 1 || ular.slice(0, -1).some(([p, q]) => p === a && q === b);
  function langkah() {
    const [a, b] = ular[0], pilih = [arah, [arah[1], arah[0]], [-arah[1], -arah[0]]].filter(([p, q]) => !kena(a + p, b + q));
    if (!pilih.length) return ulang();
    pilih.sort((p, q) => Math.abs(a + p[0] - makan[0]) + Math.abs(b + p[1] - makan[1]) - Math.abs(a + q[0] - makan[0]) - Math.abs(b + q[1] - makan[1]));
    arah = pilih[0]; const n = [a + arah[0], b + arah[1]]; ular.unshift(n);
    if (n[0] === makan[0] && n[1] === makan[1]) { if (ular.length > 22) ular.length = 7; do makan = [2 + ((Math.random() * (W - 4)) | 0), 2 + ((Math.random() * (T - 4)) | 0)]; while (ular.some(([p, q]) => p === makan[0] && q === makan[1])); } else ular.pop();
  }
  function lukis() {
    x.fillStyle = L; x.fillRect(0, 0, cv.width, cv.height); x.strokeStyle = G; x.lineWidth = 2; x.strokeRect(4, 4, cv.width - 8, cv.height - 8); x.fillStyle = G;
    for (const [a, b] of ular) x.fillRect(a * K + 0.5, b * K + 0.5, K - 1, K - 1);
    const [a, b] = makan; x.fillRect(a * K + 3, b * K, 2, 3); x.fillRect(a * K, b * K + 3, 3, 2); x.fillRect(a * K + 5, b * K + 3, 3, 2); x.fillRect(a * K + 3, b * K + 5, 2, 3);
  }
  function putar(t) { if (!bantu.tenang && t - lalu > 150) { lalu = t; langkah(); lukis(); } raf = requestAnimationFrame(putar); }
  ulang(); lukis(); raf = requestAnimationFrame(putar);
  return () => cancelAnimationFrame(raf);
}
