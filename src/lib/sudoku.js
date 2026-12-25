// Sudoku mini: 4x4 (kotak 2x2) dan 6x6 (kotak 2 baris x 3 kolom). Soal dijamin punya satu jawaban.
export const UKURAN = { 4: { br: 2, bc: 2 }, 6: { br: 2, bc: 3 } };
export const TARGET = { 4: { mudah: 10, sedang: 8, sulit: 6 }, 6: { mudah: 22, sedang: 17, sulit: 13 } };

const acak = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function boleh(g, n, i, v) {
  const { br, bc } = UKURAN[n], r = (i / n) | 0, c = i % n;
  for (let k = 0; k < n; k++) if (g[r * n + k] === v || g[k * n + c] === v) return false;
  const r0 = r - (r % br), c0 = c - (c % bc);
  for (let y = 0; y < br; y++) for (let x = 0; x < bc; x++) if (g[(r0 + y) * n + c0 + x] === v) return false;
  return true;
}

// hitung jawaban (berhenti di `batas`), pakai sel dengan pilihan paling sedikit dulu
export function hitung(g0, n, batas = 2) {
  const g = g0.slice(); let total = 0;
  (function cari() {
    if (total >= batas) return;
    let best = -1, pil = null;
    for (let i = 0; i < g.length; i++) {
      if (g[i]) continue;
      const p = []; for (let v = 1; v <= n; v++) if (boleh(g, n, i, v)) p.push(v);
      if (!p.length) return;
      if (!pil || p.length < pil.length) { best = i; pil = p; if (p.length === 1) break; }
    }
    if (best < 0) { total++; return; }
    for (const v of pil) { g[best] = v; cari(); if (total >= batas) break; }
    g[best] = 0;
  })();
  return total;
}

function isiPenuh(n) {
  const g = new Array(n * n).fill(0);
  (function isi(i) {
    if (i === g.length) return true;
    for (const v of acak([...Array(n).keys()].map((x) => x + 1))) if (boleh(g, n, i, v)) { g[i] = v; if (isi(i + 1)) return true; g[i] = 0; }
    return false;
  })(0);
  return g;
}

export function buatSoal(n, level) {
  const jawab = isiPenuh(n), soal = jawab.slice(), target = TARGET[n][level];
  let ada = n * n;
  for (const i of acak([...soal.keys()])) {
    if (ada <= target) break;
    const v = soal[i]; soal[i] = 0;
    if (hitung(soal, n, 2) !== 1) soal[i] = v; else ada--;
  }
  return { soal, jawab };
}

// sel yang bentrok (angka sama di baris, kolom, atau kotak yang sama)
export function bentrok(g, n) {
  const { br, bc } = UKURAN[n], s = new Set();
  const grup = [];
  for (let r = 0; r < n; r++) grup.push([...Array(n).keys()].map((c) => r * n + c));
  for (let c = 0; c < n; c++) grup.push([...Array(n).keys()].map((r) => r * n + c));
  for (let r0 = 0; r0 < n; r0 += br) for (let c0 = 0; c0 < n; c0 += bc) { const a = []; for (let y = 0; y < br; y++) for (let x = 0; x < bc; x++) a.push((r0 + y) * n + c0 + x); grup.push(a); }
  for (const a of grup) { const m = {}; for (const i of a) if (g[i]) (m[g[i]] ||= []).push(i); for (const k in m) if (m[k].length > 1) m[k].forEach((i) => s.add(i)); }
  return s;
}
