import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { SEMBUNYI } from './src/config.js';
import { RUTE, SITUS, TERSEMBUNYI, gambarOg, judulPenuh } from './src/lib/rute.js';

// Alamat resmi dan kartu pratinjau untuk WhatsApp, X, Telegram, dan lainnya
const kepala = (id) => {
  if (TERSEMBUNYI.includes(id)) return '<meta name="robots" content="noindex, nofollow">';
  const alamat = `${SITUS}/${RUTE[id].jalur ? RUTE[id].jalur + '/' : ''}`;
  const og = { type: 'website', site_name: 'Game Origin', locale: 'id_ID', url: alamat, title: RUTE[id].judul, description: RUTE[id].ket, image: gambarOg(id), 'image:width': 1200, 'image:height': 630, 'image:alt': RUTE[id].judul };
  return [`<link rel="canonical" href="${alamat}">`, ...Object.entries(og).map(([k, v]) => `<meta property="og:${k}" content="${v}">`), '<meta name="twitter:card" content="summary_large_image">'].join('\n');
};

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
        .replace('</head>', () => `${kepala(id)}\n</head>`);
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
