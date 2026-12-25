import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { SEMBUNYI } from './src/config.js';
import { RUTE, SITUS, judulPenuh } from './src/lib/rute.js';

// Satu berkas HTML per halaman, dengan judul dan deskripsinya sendiri
const halamanTerpisah = () => ({
  name: 'halaman-terpisah',
  apply: 'build',
  closeBundle() {
    const asli = readFileSync('dist/index.html', 'utf8');
    for (const [id, { jalur, ket }] of Object.entries(RUTE)) {
      if (SEMBUNYI.includes(id)) continue;
      const html = asli
        .replace(/<title>.*?<\/title>/, () => `<title>${judulPenuh(id)}</title>`)
        .replace(/(<meta name="description" content=").*?"/, (_, a) => `${a}${ket}"`)
        .replace('</head>', () => `<link rel="canonical" href="${SITUS}/${jalur ? jalur + '/' : ''}">\n</head>`);
      if (jalur) mkdirSync(`dist/${jalur}`, { recursive: true });
      writeFileSync(jalur ? `dist/${jalur}/index.html` : 'dist/index.html', html);
    }
    writeFileSync('dist/404.html', asli); // alamat yang ga dikenal menampilkan daftar game
  },
});

// `vite build` untuk web. `vite build --mode artefak` untuk satu berkas utuh (artefak claude.ai).
export default defineConfig(({ mode }) =>
  mode === 'artefak'
    ? { base: './', build: { outDir: 'dist-artefak' }, plugins: [svelte(), viteSingleFile()] }
    : { base: '/', plugins: [svelte(), halamanTerpisah()] },
);
