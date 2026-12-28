// Pemeriksa aset Simulator Pejabat Konoha: npm run cek:aset, atau npm run cek:aset -- sedan truk
import { createServer } from 'vite';

// kanvas tiruan: cukup supaya tulisan dan tekstur prosedural bisa dibuat tanpa browser
const pena = new Proxy({}, { get: (o, k) => o[k] ?? (() => ({ addColorStop() {}, width: 0, data: [] })), set: (o, k, v) => ((o[k] = v), true) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => pena, style: {} }) };

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let gagal = 0;
try {
  const { ASET, periksa } = await vite.ssrLoadModule('/src/simulator/periksa.js'), minta = process.argv.slice(2), daftar = minta.length ? minta : Object.keys(ASET);
  for (const id of daftar) {
    if (!ASET[id]) { console.log(`GAGAL  ${id}: tidak ada di daftar. Pilihan: ${Object.keys(ASET).join(', ')}`); gagal++; continue; }
    try {
      const { ukuran, segitiga, gambar, masalah } = periksa(id);
      console.log(`${masalah.length ? 'GAGAL' : 'oke  '}  ${id.padEnd(16)} ${ukuran.map((v) => v.toFixed(2)).join(' x ').padEnd(22)} m  ${String(segitiga).padStart(6)} segitiga  ${String(gambar).padStart(2)} mesh`);
      for (const m of masalah) console.log(`         - ${m}`); if (masalah.length) gagal++;
    } catch (e) { console.log(`GAGAL  ${id}: ${e.stack?.split('\n').slice(0, 3).join('\n         ')}`); gagal++; }
  }
} finally { await vite.close(); }
console.log(gagal ? `\n${gagal} aset bermasalah.` : '\nSemua aset lolos.'); process.exit(gagal ? 1 : 0);
