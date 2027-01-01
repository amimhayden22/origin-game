import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { SEMBUNYI } from './src/config.js';
import { RUTE, SITUS, TERSEMBUNYI, gambarOg, judulPenuh } from './src/lib/rute.js';

// Alamat resmi dan kartu pratinjau untuk WhatsApp, X, Telegram, dan lainnya
const kepala = (id) => {
  if (TERSEMBUNYI.includes(id)) return '<meta name="robots" content="noindex, nofollow">';
  const alamat = `${SITUS}/${RUTE[id].jalur ? RUTE[id].jalur + '/' : ''}`;
  const og = { type: 'website', site_name: 'Origin Game', locale: 'id_ID', url: alamat, title: RUTE[id].judul, description: RUTE[id].ket, image: gambarOg(id), 'image:width': 1200, 'image:height': 630, 'image:alt': RUTE[id].judul };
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

// Khusus dev (`npm run aset`): muat versi aset V1 (dari Git, commit ACUAN_V1), V2 (snapshot src/simulator/aset-v2/), dan V3 (snapshot
// src/simulator/aset-v3/) agar aset.html dapat membandingkan 4 versi (V1 Asli | V2 | V3 + Skills | V4) tanpa ikut ke production build.
const PREFIX_V1 = '/@aset-v1/', ACUAN_V1 = '9ddfadc'; // commit terakhir sebelum asetnya dirombak
const SNAPSHOT = { '/@aset-v2/': 'src/simulator/aset-v2', '/@aset-v3/': 'src/simulator/aset-v3' };
const asetBanding = () => {
  let refV1 = null;
  const cekRefV1 = () => {
    if (refV1 !== null) return refV1;
    try { execFileSync('git', ['cat-file', '-e', `${ACUAN_V1}:src/simulator/periksa.js`], { stdio: 'ignore' }); return (refV1 = ACUAN_V1); } catch { return (refV1 = ''); }
  };
  const ambilPrefix = (id) => [PREFIX_V1, ...Object.keys(SNAPSHOT)].find((p) => id?.startsWith(p)) ?? null;

  return {
    name: 'aset-banding',
    apply: 'serve',
    resolveId(source, importer) {
      if (ambilPrefix(source)) return source;
      const pref = ambilPrefix(importer);
      if (pref && (source.startsWith('./') || source.startsWith('../'))) {
        const asal = importer.slice(pref.length);
        const target = posix.normalize(posix.join(posix.dirname(asal), source));
        if (target.startsWith('src/simulator/aset/') && SNAPSHOT[pref] && !/\/(index|daftar)\.js$/.test(target)) {
          // yang tidak berubah di V2 diambil dari V3; yang baru ada di V4 langsung dari file aktif, supaya impornya cocok
          const punya = Object.keys(SNAPSHOT).slice(Object.keys(SNAPSHOT).indexOf(pref)).find((p) => existsSync(resolve(process.cwd(), SNAPSHOT[p], target.slice('src/simulator/aset/'.length))));
          return punya ? punya + target : resolve(process.cwd(), target);
        }
        if (target.startsWith('src/simulator/aset/') || target === 'src/simulator/periksa.js') return pref + target;
        return resolve(process.cwd(), target);
      }
      return null;
    },
    load(id) {
      if (id.startsWith(PREFIX_V1)) {
        const ref = cekRefV1();
        if (!ref) return 'export const ASET = {}; export const periksa = () => null;';
        return execFileSync('git', ['show', `${ref}:${id.slice(PREFIX_V1.length)}`], { encoding: 'utf8' });
      }
      const pref = ambilPrefix(id);
      if (pref) {
        const rel = id.slice(pref.length);
        if (rel.startsWith('src/simulator/aset/')) {
          const salinan = resolve(process.cwd(), SNAPSHOT[pref], rel.slice('src/simulator/aset/'.length));
          if (existsSync(salinan)) return readFileSync(salinan, 'utf8');
        }
        const diskPath = resolve(process.cwd(), rel);
        if (existsSync(diskPath)) return readFileSync(diskPath, 'utf8');
        return 'export const ASET = {}; export const periksa = () => null;';
      }
      return null;
    },
  };
};

// `vite build` untuk web. `vite build --mode artefak` untuk satu berkas utuh (artefak claude.ai).
export default defineConfig(({ mode }) =>
  mode === 'artefak'
    ? { base: './', build: { outDir: 'dist-artefak' }, plugins: [svelte(), viteSingleFile()] }
    : { base: '/', plugins: [svelte(), asetBanding(), halamanTerpisah()] },
);
