// Tokoh-tokoh V2 (anime 2D). Semuanya tokoh rekaan, digambar dengan kode, tanpa berkas gambar.
//   kepala()  muka dan rambut, titik nol di tengah muka, lebar muka sekitar 156
//   busur()   kepala sampai dada, dipakai untuk cut-in dan percakapan
//   chibi()   badan penuh, titik nol di telapak kaki, dalam sentimeter
import { PI, TAU, TINTA, antara, campur, css, gelap, terang } from './kanvas.js';

const jalur = new Map();
const P = (d) => { let p = jalur.get(d); if (!p) jalur.set(d, (p = new Path2D(d))); return p; };
const isi = (c, d, warna) => { c.fillStyle = warna; c.fill(P(d)); };
const tinta = (c, d, w = 5, warna = TINTA) => { c.strokeStyle = warna; c.lineWidth = w; c.stroke(P(d)); };
const bentuk = (c, d, warna, w = 5) => { isi(c, d, warna); if (w) tinta(c, d, w); };
const bulat = (c, x, y, rx, ry, warna, w = 0, putar = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, putar, 0, TAU); if (warna) { c.fillStyle = warna; c.fill(); } if (w) { c.strokeStyle = TINTA; c.lineWidth = w; c.stroke(); } };
const cermin = (c, gambar) => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); gambar(s); c.restore(); } };

export const TOKOH = {
  pejabat: { nama: 'Pejabat K 1', kulit: '#f6cfae', rambut: '#2a2440', mata: '#7a4a24', baju: '#2b3a78', gaya: 'peci', alis: 9 },
  ibu: { nama: 'Bu Lastri', kulit: '#f3c6a0', rambut: '#e4608a', mata: '#3f8a5a', baju: '#f7a8bd', gaya: 'hijab', alis: 5, bulu: true },
  mas: { nama: 'Mas Dimas', kulit: '#e9b48c', rambut: '#3a2b55', mata: '#2f7fc4', baju: '#24a08c', gaya: 'jabrik', alis: 8 },
  bapak: { nama: 'Pak Slamet', kulit: '#dfa57c', rambut: '#8d8ba0', mata: '#4a3a5a', baju: '#c9762c', gaya: 'bapak', alis: 11, kumis: true },
  mbak: { nama: 'Mbak Rara', kulit: '#f8d3b4', rambut: '#8a4a34', mata: '#b0581e', baju: '#ffcf4a', gaya: 'kuda', alis: 5, bulu: true },
  adik: { nama: 'Adik Bimo', kulit: '#eebb94', rambut: '#4b3322', mata: '#3b7f3f', baju: '#e8504a', gaya: 'mangkuk', alis: 6 },
  asasin: { nama: 'Ninja Sarung', kulit: '#e9b48c', rambut: '#7a2f4e', mata: '#c8283c', baju: '#33284f', gaya: 'sarung', alis: 9 },
};
export const WARGA = ['ibu', 'mas', 'bapak', 'mbak', 'adik'];

// ===== mata =====
function mata(c, jenis, warna, bulu) { // sisi luar mata = +x
  if (jenis === 'senang') { tinta(c, 'M-22,8 Q0,-22 23,7', 7.5); if (bulu) tinta(c, 'M20,2 L30,-3', 5); return; }
  if (jenis === 'pejam') { tinta(c, 'M-22,-4 Q0,16 23,-5', 7.5); return; }
  const kaget = jenis === 'kaget', marah = jenis === 'marah', jahil = jenis === 'jahil';
  const putih = kaget ? 'M-22,0 C-22,-32 22,-32 23,0 C23,29 -22,29 -22,0Z' : marah ? 'M-23,3 L23,-17 C26,4 17,23 1,24 C-13,24 -21,14 -23,3Z' : jahil ? 'M-23,-3 L24,-9 C25,8 16,23 0,24 C-14,23 -22,10 -23,-3Z' : 'M-21,-5 C-16,-25 14,-28 23,-10 C25,7 16,25 0,26 C-14,26 -22,11 -21,-5Z';
  isi(c, putih, '#ffffff'); c.save(); c.clip(P(putih));
  const rx = kaget ? 8 : 16.5, ry = kaget ? 10 : 23, y = kaget ? 0 : 2, g = c.createLinearGradient(0, y - ry, 0, y + ry);
  g.addColorStop(0, gelap(warna, 0.72)); g.addColorStop(0.45, warna); g.addColorStop(1, terang(warna, 0.5));
  bulat(c, 0, y, rx, ry, g, kaget ? 3 : 3.5); if (!kaget) { bulat(c, 0, y - 1, 7, 11, '#1b1230'); bulat(c, 2, y + 14, 9, 5, css('#ffffff', 0.35)); }
  isi(c, 'M-30,-34 H30 V-12 Q0,-22 -30,-8Z', 'rgba(60,40,110,.28)');
  bulat(c, kaget ? -2 : -6, kaget ? -3 : -8, kaget ? 3 : 7, kaget ? 3 : 8.5, '#fff'); if (!kaget) bulat(c, 7, 11, 3.4, 3.8, '#fff'); c.restore();
  if (kaget) { tinta(c, putih, 5); return; }
  if (marah) isi(c, 'M-27,5 L-24,-4 L25,-24 L33,-22 L25,-11 L-21,8Z', TINTA);
  else if (jahil) isi(c, 'M-26,1 L-24,-9 L26,-15 L33,-13 L25,-5 L-21,1Z', TINTA);
  else { isi(c, 'M-25,-1 C-19,-28 14,-36 27,-13 L34,-17 C31,-6 28,-5 24,-4 C14,-21 -11,-20 -20,1Z', TINTA); if (bulu) isi(c, 'M22,-18 L35,-27 L30,-12Z', TINTA); }
  tinta(c, 'M-9,26 Q4,30 15,21', 3);
}

// ===== mulut =====
const MULUT = {
  senyum(c) { tinta(c, 'M-19,-3 Q0,11 20,-4', 5); },
  tawa(c) { bentuk(c, 'M-27,-9 Q0,-2 27,-9 Q24,25 0,27 Q-24,25 -27,-9Z', '#97263c', 4.5); c.save(); c.clip(P('M-27,-9 Q0,-2 27,-9 Q24,25 0,27 Q-24,25 -27,-9Z')); isi(c, 'M-30,-12 H30 V-1 Q0,5 -30,-1Z', '#fff'); bulat(c, 2, 25, 17, 11, '#ff8d97'); c.restore(); },
  teriak(c) { const d = 'M-29,-13 Q0,-22 29,-13 L22,27 Q0,34 -22,27Z'; bentuk(c, d, '#8b1f36', 5); c.save(); c.clip(P(d)); isi(c, 'M-32,-24 H32 V-6 H-32Z M-32,23 H32 V40 H-32Z', '#fff'); bulat(c, 0, 24, 15, 11, '#ff7f8d'); tinta(c, 'M-10,-20 V-6 M10,-20 V-6 M0,-20 V-6', 2); c.restore(); },
  datar(c) { tinta(c, 'M-15,3 L16,1', 5); },
  cemberut(c) { tinta(c, 'M-19,9 Q0,-9 19,8', 5); },
  gelombang(c) { tinta(c, 'M-24,4 Q-16,-6 -8,3 T8,3 T24,2', 5); },
  seringai(c) { const d = 'M-29,-8 Q2,6 31,-14 Q26,18 2,18 Q-20,18 -29,-8Z'; bentuk(c, d, '#fff', 4.5); tinta(c, 'M-24,4 Q2,12 27,0 M-12,-2 V16 M2,0 V18 M16,-4 V15', 2.2); },
  melongo(c) { bulat(c, 0, 6, 10, 14, '#97263c', 4.5); },
};
// ekspresi: [mata, mulut, alis miring, alis naik, rona]
const EKSPRESI = {
  senyum: ['biasa', 'senyum', 0, 0, 0.5], tawa: ['senang', 'tawa', -0.1, 5, 0.9], ramah: ['biasa', 'tawa', -0.08, 4, 0.8], tenang: ['biasa', 'datar', 0, 0, 0.2],
  marah: ['marah', 'teriak', 0.42, -5, 0], kesal: ['marah', 'cemberut', 0.34, -4, 0], kaget: ['kaget', 'melongo', -0.12, 12, 0], panik: ['kaget', 'gelombang', -0.3, 9, 0.3],
  jahil: ['jahil', 'seringai', 0.3, -2, 0], menyesal: ['biasa', 'cemberut', -0.36, 3, 0.3], lega: ['pejam', 'senyum', -0.12, 4, 0.7],
};
export const kedip = (wk, i = 0) => (wk * 0.9 + i * 1.7) % 3.4 < 0.12;

// ===== rambut dan penutup kepala =====
const BELAKANG = {
  kuda(c, t) { const r = t.rambut; bentuk(c, 'M40,-92 C120,-130 168,-70 150,0 C142,44 156,70 134,112 C128,84 112,72 112,36 C108,-8 96,-34 58,-44Z', r); tinta(c, 'M120,-70 C140,-30 124,10 134,58', 4, gelap(r, 0.35)); bentuk(c, 'M-86,-20 C-96,-110 -40,-134 0,-132 C44,-134 94,-106 86,-18 C92,14 84,34 74,48 L-74,48 C-84,34 -92,14 -86,-20Z', gelap(r, 0.3)); },
  jabrik(c, t) { bentuk(c, 'M-82,30 C-98,-10 -96,-60 -76,-92 L76,-92 C96,-60 98,-10 82,30Z', gelap(t.rambut, 0.35)); },
  hijab(c, t) { bentuk(c, 'M-94,-10 C-104,-110 -50,-140 0,-140 C50,-140 104,-110 94,-10 C100,50 112,92 128,128 L-128,128 C-112,92 -100,50 -94,-10Z', gelap(t.rambut, 0.18)); },
  mangkuk(c, t) { bentuk(c, 'M-86,18 C-98,-70 -60,-124 0,-124 C60,-124 98,-70 86,18Z', gelap(t.rambut, 0.35)); },
  peci(c, t) { bentuk(c, 'M-82,26 C-92,-20 -90,-60 -78,-86 L78,-86 C90,-60 92,-20 82,26Z', gelap(t.rambut, 0.2)); },
  bapak(c, t) { bentuk(c, 'M-82,16 C-92,-30 -88,-60 -74,-84 L74,-84 C88,-60 92,-30 82,16Z', gelap(t.rambut, 0.3)); },
  sarung(c, t) { bentuk(c, 'M58,-88 C96,-120 134,-112 146,-86 C126,-84 118,-74 112,-62 C138,-58 150,-40 148,-14 C122,-34 96,-40 70,-44Z', gelap(t.rambut, 0.2)); },
};
const kilapRambut = (c, d, warna) => { c.save(); c.clip(P(d)); isi(c, 'M-90,-92 Q0,-62 90,-94 L92,-80 L70,-72 L62,-84 L44,-66 L34,-80 L10,-62 L-2,-78 L-26,-62 L-38,-80 L-58,-68 L-90,-78Z', warna); c.restore(); };
const DEPAN = {
  jabrik(c, t) {
    const d = 'M-84,8 C-100,-34 -98,-72 -112,-96 L-82,-92 L-94,-138 L-54,-116 L-46,-160 L-14,-126 L14,-168 L30,-126 L70,-146 L66,-108 L108,-112 L90,-80 C100,-40 94,-20 84,10 L72,-34 L58,-4 L44,-44 L22,-2 L8,-46 L-18,-4 L-30,-46 L-52,2 L-64,-38Z';
    bentuk(c, d, t.rambut); kilapRambut(c, d, terang(t.rambut, 0.32));
  },
  kuda(c, t) {
    const d = 'M-88,40 C-104,-40 -92,-128 0,-134 C92,-130 104,-40 88,38 C80,20 76,-4 72,-32 C52,-34 34,-50 24,-76 C10,-44 -30,-28 -66,-30 C-74,-6 -78,20 -88,40Z';
    bentuk(c, d, t.rambut); kilapRambut(c, d, terang(t.rambut, 0.34)); bentuk(c, 'M58,-104 L92,-126 L88,-98 L104,-78 L66,-86Z', '#ff5f7a', 4);
  },
  mangkuk(c, t) {
    const d = 'M-88,14 C-102,-80 -58,-128 0,-128 C58,-128 102,-80 88,14 C80,0 76,-14 74,-26 L52,-18 L40,-30 L16,-16 L0,-30 L-20,-16 L-40,-30 L-54,-18 L-74,-26 C-76,-14 -80,0 -88,14Z';
    bentuk(c, d, t.rambut); kilapRambut(c, d, terang(t.rambut, 0.3));
  },
  peci(c, t) {
    const r = 'M-84,20 C-94,-20 -90,-44 -80,-58 L80,-58 C90,-44 94,-20 84,20 L74,-10 L70,-32 L58,-10 L44,-36 L22,-8 L6,-38 L-22,-10 L-34,-36 L-56,-6 L-66,-32 L-74,-8Z';
    bentuk(c, r, t.rambut); isi(c, 'M-60,-44 L-46,-34 L-34,-44 L-20,-32 L-6,-46 L10,-34 L26,-46Z', terang(t.rambut, 0.28));
    bentuk(c, 'M-86,-46 C-90,-78 -84,-112 -70,-120 C-26,-131 28,-131 72,-120 C84,-112 90,-78 86,-46 C40,-62 -40,-62 -86,-46Z', '#1a1730');
    isi(c, 'M-75,-62 C-77,-84 -73,-104 -65,-112 C-54,-116 -46,-118 -40,-119 C-51,-102 -54,-84 -52,-64 C-62,-62 -68,-60 -75,-58Z', '#3b3566'); tinta(c, 'M-82,-62 C-40,-76 40,-76 82,-62', 3, '#4a4380');
    bentuk(c, 'M54,-108 l4.4,9.6 10.4,1 -7.8,7 2.6,10.4 -9.6,-5.2 -9.6,5.2 2.6,-10.4 -7.8,-7 10.4,-1Z', '#ffd45e', 3);
  },
  hijab(c, t) {
    const r = t.rambut; c.save(); c.clip(P('M-160,-170 H160 V170 H-160Z M-70,-10 C-72,-66 -40,-86 0,-86 C40,-86 72,-66 70,-10 C70,40 44,84 0,98 C-44,84 -70,40 -70,-10Z'), 'evenodd');
    bentuk(c, 'M-92,-8 C-102,-108 -50,-138 0,-138 C50,-138 102,-108 92,-8 C94,40 104,70 120,116 C70,150 -70,150 -120,116 C-104,70 -94,40 -92,-8Z', r); isi(c, 'M-60,-104 C-30,-128 30,-130 62,-104 C40,-116 -30,-116 -60,-104Z', terang(r, 0.45));
    isi(c, 'M92,-8 C94,40 104,70 120,116 C96,130 70,138 44,140 C70,100 84,50 84,-8Z', gelap(r, 0.22)); c.restore();
    tinta(c, 'M-70,-10 C-72,-66 -40,-86 0,-86 C40,-86 72,-66 70,-10 C70,40 44,84 0,98 C-44,84 -70,40 -70,-10Z', 5); tinta(c, 'M-40,104 Q0,128 60,112 M-62,118 Q-10,146 40,136', 3.5, gelap(r, 0.4)); bentuk(c, 'M-52,98 a9,9 0 1 0 .1,0Z', '#ffe27a', 3);
  },
  bapak(c, t) { cermin(c, () => bentuk(c, 'M-84,18 C-94,-26 -88,-62 -72,-84 C-60,-78 -58,-56 -66,-40 C-70,-20 -72,-2 -76,14Z', t.rambut)); bentuk(c, 'M-78,-58 C-72,-122 70,-126 78,-58 C60,-84 30,-90 -4,-84 C-34,-90 -62,-80 -78,-58Z', t.rambut); isi(c, 'M-50,-90 C-20,-108 20,-108 40,-98 C10,-100 -20,-98 -50,-84Z', terang(t.rambut, 0.4)); },
  sarung(c, t) { // sarung kotak-kotak yang dililit jadi topeng, cuma matanya yang kelihatan
    const luar = 'M-90,40 C-104,-70 -70,-134 0,-136 C70,-134 104,-70 90,40 C78,84 40,112 0,114 C-40,112 -78,84 -90,40Z', lubang = 'M-74,-12 C-50,-34 50,-36 76,-14 C78,8 72,26 62,34 C30,22 -30,22 -62,34 C-72,24 -76,8 -74,-12Z';
    c.save(); c.clip(P('M-180,-180 H180 V180 H-180Z ' + lubang), 'evenodd'); isi(c, luar, t.rambut); c.save(); c.clip(P(luar));
    c.strokeStyle = 'rgba(255,214,120,.8)'; c.lineWidth = 5; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * 34, -150); c.quadraticCurveTo(i * 44, 0, i * 30, 130); c.stroke(); c.beginPath(); c.moveTo(-120, i * 34); c.quadraticCurveTo(0, i * 34 - 16, 120, i * 34); c.stroke(); }
    c.strokeStyle = 'rgba(38,140,120,.65)'; c.lineWidth = 11; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * 34 + 17, -150); c.quadraticCurveTo(i * 44 + 22, 0, i * 30 + 15, 130); c.stroke(); c.beginPath(); c.moveTo(-120, i * 34 + 17); c.quadraticCurveTo(0, i * 34 + 1, 120, i * 34 + 17); c.stroke(); }
    isi(c, 'M96,-60 C100,60 60,120 0,118 C50,90 74,40 70,-90Z', 'rgba(30,12,60,.35)'); c.restore(); tinta(c, luar, 5.5); c.restore();
    tinta(c, lubang, 5.5); tinta(c, 'M-78,52 Q-10,30 78,58 M-60,80 Q0,60 62,84', 3.5, gelap(t.rambut, 0.45));
  },
};

export function kepala(c, t, ekspresi = 'senyum', { toleh = 0, kedipan = false, noda = '' } = {}) {
  const [mt, ml, miring, naik, rona] = EKSPRESI[ekspresi] ?? EKSPRESI.senyum, bayang = campur(t.kulit, '#b0527a', 0.32), gs = toleh * 15;
  c.lineJoin = c.lineCap = 'round'; BELAKANG[t.gaya]?.(c, t);
  if (t.gaya !== 'hijab' && t.gaya !== 'sarung') for (const s of [-1, 1]) { bulat(c, s * 80 - toleh * 5, 20, 13, 19, t.kulit, 5); bulat(c, s * 81 - toleh * 5, 21, 6, 11, bayang); }
  const muka = 'M-77,-30 C-81,20 -72,48 -47,72 C-28,90 -12,101 0,102 C12,101 28,90 47,72 C72,48 81,20 77,-30 C76,-96 -76,-96 -77,-30Z';
  bentuk(c, muka, t.kulit, 5.5); c.save(); c.clip(P(muka)); isi(c, 'M-90,-100 H90 V-24 L66,-12 L48,-26 L22,2 L8,-24 L-18,4 L-32,-26 L-56,6 L-72,-20 L-90,-6Z', bayang); isi(c, 'M84,-30 C78,40 40,88 -6,104 L84,110Z', bayang); c.restore();
  if (rona) for (const s of [-1, 1]) { c.save(); c.translate(s * 48 + gs, 45); c.globalAlpha = rona; bulat(c, 0, 0, 15, 8, 'rgba(255,96,110,.45)'); tinta(c, 'M-8,4 L-4,-4 M0,4 L4,-4 M8,4 L12,-4', 2.4, 'rgba(226,60,84,.8)'); c.restore(); }
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 36 + gs, 18); c.scale(s * (1 - Math.max(0, s * toleh) * 0.16), 1); /* mata yang jauh sedikit lebih sempit */ mata(c, kedipan && mt !== 'kaget' ? 'pejam' : mt, t.mata, t.bulu);
    c.translate(0, -38 - naik); c.rotate(-miring); c.fillStyle = t.gaya === 'hijab' ? '#5a3a34' : t.gaya === 'sarung' ? TINTA : gelap(t.rambut, 0.35); const a = t.alis ?? 7; c.beginPath(); c.moveTo(-25, a * 0.4); c.quadraticCurveTo(2, -a * 1.1, 28, 1); c.quadraticCurveTo(4, a * 0.35, -24, a); c.closePath(); c.fill(); c.restore();
  }
  tinta(c, 'M0,46 L5,55 L-2,57', 3.6); // hidung kecil saja, khas anime
  c.save(); c.translate(gs * 1.2, t.kumis ? 80 : 76); c.scale(t.kumis ? 0.72 : 0.86, t.kumis ? 0.6 : 0.8); MULUT[ml](c); c.restore();
  if (t.kumis) { c.save(); c.translate(gs * 1.2, 64); bentuk(c, 'M0,-5 C-14,-12 -30,-4 -40,9 C-26,9 -12,11 0,4 C12,11 26,9 40,9 C30,-4 14,-12 0,-5Z', gelap(t.rambut, 0.25), 3.5); c.restore(); }
  DEPAN[t.gaya]?.(c, t); if (noda) lukisNoda(c, noda);
  if (mt === 'marah') { c.save(); c.translate(62, -70); uratMarah(c, 22); c.restore(); }
  if (ekspresi === 'panik' || ekspresi === 'menyesal') bentuk(c, 'M84,-42 C104,-16 102,4 88,4 C74,4 72,-14 84,-42Z', '#9fdcff', 4);
}
export function uratMarah(c, r, warna = '#ff2f45') { // tanda marah khas komik
  c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, k] of [[0.62, '#fff'], [0.32, warna]]) { c.strokeStyle = k; c.lineWidth = r * w; for (let i = 0; i < 4; i++) { c.save(); c.rotate((i * PI) / 2 + 0.15); c.beginPath(); c.moveTo(r * 0.24, -r); c.quadraticCurveTo(r * 0.28, -r * 0.28, r, -r * 0.24); c.stroke(); c.restore(); } } c.restore();
}
function lukisNoda(c, jenis) {
  if (jenis === 'telur') { bentuk(c, 'M-60,-92 C-30,-126 40,-124 60,-90 C74,-70 66,-50 58,-30 C52,-10 40,-20 38,-40 C30,-56 20,-40 16,-22 C10,0 -4,-6 -6,-30 C-14,-52 -30,-40 -34,-20 C-42,-4 -54,-16 -52,-40 C-66,-60 -72,-82 -60,-96Z', '#fffdf2', 4.5); bulat(c, 4, -80, 23, 18, '#ffc62e', 4); bulat(c, -3, -86, 7, 5, '#fff3c0'); }
  else if (jenis === 'tomat') { bentuk(c, 'M-64,-90 L-40,-106 L-24,-132 L0,-108 L34,-128 L40,-98 L72,-88 L54,-64 C60,-30 50,-8 42,-14 C34,-34 26,-44 18,-30 C10,8 -2,4 -6,-24 C-16,-46 -30,-30 -36,-14 C-46,-20 -44,-44 -48,-60Z', '#e8342f', 4.5); bulat(c, 10, -82, 8, 5, '#ffd2a0'); bulat(c, -18, -76, 6, 4, '#ffd2a0'); }
  else if (jenis === 'sandal') { c.save(); c.translate(12, -118); c.rotate(-0.35); bentuk(c, 'M-66,-6 C-70,-34 -30,-36 0,-28 C40,-40 76,-28 74,-2 C72,24 30,22 0,14 C-36,24 -64,20 -66,-6Z', '#3da5ff', 5); tinta(c, 'M44,-4 L8,-22 M44,-4 L10,12', 7, '#fff'); c.restore(); }
  else if (jenis === 'air') { for (const [x, y, r] of [[-66, -30, 11], [-40, 34, 9], [58, 10, 12], [70, -52, 9], [20, 62, 8], [-20, -104, 12], [34, -110, 9]]) bentukTetes(c, x, y, r); }
}
function bentukTetes(c, x, y, r) { c.save(); c.translate(x, y); c.scale(r / 10, r / 10); bentuk(c, 'M0,-16 C10,-2 10,10 0,10 C-10,10 -10,-2 0,-16Z', '#8fd8ff', 3.5); bulat(c, -3, 2, 2, 3, '#fff'); c.restore(); }

// ===== badan sampai dada =====
const BADAN = 'M-150,360 C-154,210 -128,164 -54,138 L0,150 L54,138 C128,164 154,210 150,360Z';
function telapak(c, kulit) { // telapak tangan terbuka, titik nol di pergelangan
  bentuk(c, 'M-22,4 C-30,-20 -36,-34 -48,-48 C-56,-60 -42,-70 -32,-58 L-22,-46 L-30,-92 C-32,-106 -16,-108 -12,-94 L-6,-62 L-4,-104 C-3,-118 13,-118 13,-104 L12,-62 L20,-98 C24,-111 38,-107 35,-94 L28,-54 L38,-76 C44,-88 56,-80 52,-69 C44,-42 34,-18 26,4Z', kulit, 5.5);
  tinta(c, 'M-14,-34 Q4,-26 18,-36', 3, campur(kulit, '#b0527a', 0.5));
}
export function busur(c, t, ekspresi, { toleh = 0, kedipan = false, noda = '', lambai = null, kepal = null } = {}) {
  c.lineJoin = c.lineCap = 'round'; const bayang = campur(t.kulit, '#b0527a', 0.36), sisiG = (d, w) => { c.save(); c.clip(P(BADAN)); isi(c, d, w); c.restore(); };
  if (lambai !== null) { // lengan terangkat, melambai
    c.save(); c.translate(-128, 250); c.rotate(-0.34 + lambai * 0.14); bentuk(c, 'M-40,60 C-46,-10 -40,-60 -30,-112 L36,-112 C44,-50 50,0 46,60Z', t.baju, 5.5); bentuk(c, 'M-34,-108 H40 V-130 H-34Z', t === TOKOH.pejabat ? '#fff' : gelap(t.baju, 0.3), 5); c.translate(2, -128); c.rotate(lambai * 0.3); c.scale(1.1, 1.1); telapak(c, t.kulit); c.restore();
  }
  if (t.gaya === 'kuda') { c.save(); BELAKANG.kuda(c, t); c.restore(); }
  bentuk(c, 'M-27,70 V140 Q0,172 27,140 V70Z', t.kulit, 5.5); c.save(); c.clip(P('M-27,70 V140 Q0,172 27,140 V70Z')); isi(c, 'M-40,70 H40 V112 Q0,132 -40,104Z', bayang); c.restore();
  bentuk(c, BADAN, t.baju, 6); sisiG('M150,360 C154,210 128,164 60,140 C92,190 98,260 92,360Z', gelap(t.baju, 0.3));
  if (t === TOKOH.pejabat) {
    isi(c, 'M-46,138 L0,300 L46,138 L26,126 H-26Z', '#ffffff'); isi(c, 'M46,138 L0,300 L18,170Z', '#cfd6ee'); tinta(c, 'M-46,138 L0,300 L46,138', 5);
    bentuk(c, 'M-15,158 L15,158 L9,184 L-9,184Z', '#d8303f', 4.5); bentuk(c, 'M-9,184 L9,184 L19,262 L0,300 L-19,262Z', '#e4404d', 4.5); isi(c, 'M4,186 L9,184 L19,262 L4,290Z', '#a81f37');
    bentuk(c, 'M-28,124 L-48,140 L-16,170 L0,150Z', '#fff', 4.5); bentuk(c, 'M28,124 L48,140 L16,170 L0,150Z', '#e6eafa', 4.5);
    bentuk(c, 'M-50,136 L-84,176 L-60,190 L-72,206 L0,306 L-30,196Z', terang(t.baju, 0.14), 5); bentuk(c, 'M50,136 L84,176 L60,190 L72,206 L0,306 L30,196Z', gelap(t.baju, 0.16), 5);
    bentuk(c, 'M62,232 h40 v26 h-40Z', '#1a1730', 4); bentuk(c, 'M-94,226 l6,12 13,1 -10,9 4,13 -13,-7 -12,7 4,-13 -10,-9 13,-1Z', '#ffd45e', 3.5);
  } else if (t.gaya === 'bapak') { // kemeja batik
    c.save(); c.clip(P(BADAN)); c.strokeStyle = 'rgba(255,232,170,.75)'; c.lineWidth = 5; for (let y = 170; y < 380; y += 44) for (let x = -140 + ((y / 44) % 2) * 30; x < 160; x += 60) { c.beginPath(); c.ellipse(x, y, 17, 9, 0.7, 0, TAU); c.stroke(); bulat(c, x, y, 4, 4, 'rgba(90,34,20,.9)'); } c.restore();
    bentuk(c, 'M-54,134 L-70,160 L-20,196 L0,152Z M54,134 L70,160 L20,196 L0,152Z', terang(t.baju, 0.16)); tinta(c, 'M0,180 V360', 4); for (const y of [214, 262, 310]) bulat(c, 0, y, 5, 5, '#ffe9b8', 2.5);
  } else if (t.gaya === 'jabrik') { bentuk(c, 'M-40,142 L-14,360 L14,360 L40,142 Q0,186 -40,142Z', '#f4f6ff'); bentuk(c, 'M-54,134 C-78,152 -84,176 -76,196 L-32,170 L-28,146Z M54,134 C78,152 84,176 76,196 L32,170 L28,146Z', gelap(t.baju, 0.2)); tinta(c, 'M-100,230 H-50 M100,230 H50', 4, terang(t.baju, 0.5)); }
  else if (t.gaya === 'kuda') { bentuk(c, 'M-40,140 Q0,192 40,140 L46,150 Q0,214 -46,150Z', '#ffffff', 4.5); bentuk(c, 'M0,232 c-14,-18 -34,-4 -22,14 l22,20 22,-20 c12,-18 -8,-32 -22,-14Z', '#ff6a86', 4); }
  else if (t.gaya === 'mangkuk') { bentuk(c, 'M-44,140 Q0,184 44,140 L50,150 Q0,204 -50,150Z', '#ffffff', 4.5); tinta(c, 'M-110,236 H110 M-114,256 H114', 9, '#ffffff'); }
  else if (t.gaya === 'sarung') { bentuk(c, 'M-60,134 L10,300 L60,134 L40,130 L6,220 L-38,130Z', '#6a5a9a', 4.5); bentuk(c, 'M-150,316 L150,300 V336 L-150,350Z', t.rambut); }
  c.save(); if (t.gaya === 'kuda') { const asli = BELAKANG.kuda; BELAKANG.kuda = () => {}; kepala(c, t, ekspresi, { toleh, kedipan, noda }); BELAKANG.kuda = asli; } else kepala(c, t, ekspresi, { toleh, kedipan, noda }); c.restore();
  if (kepal !== null) { // kepalan tangan ke depan
    c.save(); c.translate(-112, 250 + kepal * 14); bentuk(c, 'M-34,120 C-36,70 -34,40 -30,22 L34,22 C40,50 42,80 40,120Z', t.baju, 5.5); bentuk(c, 'M-38,-26 C-44,-52 -20,-60 -4,-54 C14,-62 40,-52 38,-28 C42,0 34,24 0,26 C-32,26 -40,2 -38,-26Z', t.kulit, 5.5); tinta(c, 'M-20,-52 Q-24,-34 -18,-22 M0,-54 Q-4,-34 2,-22 M20,-52 Q18,-34 22,-22 M-38,-20 Q0,-8 38,-22', 4); c.restore();
  }
}

// ===== chibi: badan penuh dalam sentimeter, tinggi sekitar 170 =====
function lengan(c, x0, y0, x1, y1, x2, y2, baju, kulit, w = 13) { // bahu, siku, tangan
  for (const [t, k] of [[w + 5, TINTA], [w, baju]]) { c.strokeStyle = k; c.lineWidth = t; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(antara(x1, x2, 0.8), antara(y1, y2, 0.8)); c.stroke(); }
  bulat(c, x2, y2, 8.5, 8.5, kulit, 2.5);
}
// pose: [siku kiri x, y, tangan kiri x, y, siku kanan x, y, tangan kanan x, y]
const POSE = {
  santai: [-31, -74, -32, -54, 31, -74, 32, -54], dada: [-32, -76, -26, -56, 38, -104, 44, -134], sorak: [-40, -106, -46, -140, 40, -106, 46, -140], pinggang: [-42, -78, -22, -62, 40, -104, 36, -138],
  tunjuk: [-42, -78, -22, -62, 36, -88, 56, -96], bidik: [-24, -84, 2, -92, 34, -84, 16, -94], lempar: [-34, -84, -44, -100, 40, -112, 34, -146], foto: [-32, -86, -14, -112, 32, -86, 14, -112], lari: [-38, -84, -50, -98, 36, -76, 46, -62],
};
const CELANA = { ibu: '#8c5fb0', mas: '#3b4470', bapak: '#5a4632', mbak: '#4a78c4', adik: '#3b4470', asasin: '#241b3c', pejabat: '#222d5e' };
export function chibi(c, id, { pose = 'santai', ekspresi = 'senyum', toleh = 0, ayun = 0, langkah = 0, noda = '', kedipan = false, kaki = true } = {}) {
  const t = TOKOH[id], [a, b, d, e, f, g, h, i] = POSE[pose] ?? POSE.santai, celana = CELANA[id] ?? '#3b4470'; c.lineJoin = c.lineCap = 'round';
  if (kaki) for (const s of [-1, 1]) {
    const l = langkah * s * 12; for (const [w, k] of [[20, TINTA], [15, celana]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(s * 10, -48); c.lineTo(s * 11 + l, -10 - Math.max(0, langkah * s) * 8); c.stroke(); }
    bulat(c, s * 12 + l * 1.15, -5 - Math.max(0, langkah * s) * 8, 12, 6.5, id === 'pejabat' ? '#1a1730' : '#f4f2ff', 2.6);
  }
  if (id === 'ibu') bentuk(c, 'M-20,-60 L-29,-14 Q0,-6 29,-14 L20,-60Z', celana, 3);
  lengan(c, -20, -92, a, b, d - (pose === 'sorak' ? ayun * 6 : 0), e, t.baju, t.kulit);
  bentuk(c, 'M-22,-98 C-28,-80 -27,-60 -24,-42 Q0,-36 24,-42 C27,-60 28,-80 22,-98 Q0,-106 -22,-98Z', t.baju, 3); isi(c, 'M22,-97 C28,-80 27,-60 24,-43 Q16,-40 8,-40 C14,-60 14,-80 10,-101Z', gelap(t.baju, 0.28));
  if (id === 'pejabat') { isi(c, 'M-9,-100 L0,-62 L9,-100Z', '#fff'); bentuk(c, 'M-3,-96 H3 L5,-72 L0,-64 L-5,-72Z', '#e4404d', 1.6); tinta(c, 'M-10,-100 L0,-60 L10,-100', 2.4); tinta(c, 'M0,-60 V-42', 2); }
  if (id === 'asasin') { bentuk(c, 'M-25,-58 L25,-62 V-50 L-25,-46Z', t.rambut, 2.4); tinta(c, 'M-14,-100 L8,-62 M14,-100 L-2,-74', 3, '#8a7ac0'); }
  if (id === 'adik') tinta(c, 'M-23,-76 H23', 4.5, '#fff'); if (id === 'mbak') bulat(c, -4, -76, 5, 5, '#ff6a86', 1.6);
  if (id === 'bapak') for (const [x, y] of [[-14, -84], [2, -72], [-12, -58], [14, -88], [15, -58]]) bulat(c, x, y, 4.5, 2.6, null, 1.6, 0.7);
  lengan(c, 20, -92, f, g, h + ayun * (pose === 'dada' ? 11 : 6), i, t.baju, t.kulit);
  if (pose === 'foto') { c.fillStyle = '#1a1730'; c.fillRect(-9, -122, 18, 12); }
  c.save(); c.translate(toleh * 2, -126); c.rotate(ayun * 0.03); c.scale(0.335, 0.335); kepala(c, t, ekspresi, { toleh, kedipan, noda }); c.restore();
}

// ===== motor dilihat dari belakang, dengan pengendaranya (sentimeter) =====
export function motorBelakang(c, { cat = '#d93b49', jaket = '#2c6ead', helm = '#f4f6ff', patwal = false, tas = null } = {}) {
  c.lineJoin = c.lineCap = 'round'; const g3 = 3.4;
  tinta(c, 'M-12,-88 C-30,-104 -40,-108 -48,-106 M12,-88 C30,-104 40,-108 48,-106', 5); // setang
  for (const s of [-1, 1]) { tinta(c, `M${s * 40},-108 L${s * 46},-126`, 3); bulat(c, s * 50, -130, 10, 7, '#2b2745', 3); bulat(c, s * 49, -131, 6, 3.6, '#bfe4ff'); }
  bentuk(c, 'M-8,-52 V-8 Q-8,0 0,0 Q8,0 8,-8 V-52Z', '#2b2745', g3); tinta(c, 'M-3,-46 V-6 M3,-46 V-6', 1.6, '#4b4570');
  bentuk(c, 'M12,-34 L22,-36 L25,-12 L15,-10Z', '#c9cfe0', g3); // knalpot
  for (const s of [-1, 1]) { for (const [w, k] of [[21, TINTA], [16, patwal ? '#4a3a2a' : '#3b4470']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(s * 12, -78); c.lineTo(s * 27, -56); c.lineTo(s * 23, -28); c.stroke(); } bulat(c, s * 23, -23, 9, 6.5, '#1a1730', 3); }
  bentuk(c, 'M-15,-74 C-19,-60 -13,-44 -9,-38 H9 C13,-44 19,-60 15,-74Z', cat, g3); isi(c, 'M8,-72 L15,-74 C19,-60 13,-44 9,-38 H4Z', gelap(cat, 0.3)); bentuk(c, 'M-11,-66 H11 L9,-58 H-9Z', '#ff3b4e', 2.4); bentuk(c, 'M-12,-52 H12 V-41 H-12Z', patwal ? '#ffffff' : '#f7f2dc', 2.4);
  if (patwal) for (const s of [-1, 1]) { bentuk(c, s < 0 ? 'M-38,-76 H-17 V-46 H-34 Q-40,-60 -38,-76Z' : 'M38,-76 H17 V-46 H34 Q40,-60 38,-76Z', '#f7f9ff', g3); c.fillStyle = '#2f4fae'; c.fillRect(s < 0 ? -36 : 18, -64, 18, 5); }
  // badan
  lengan(c, -20, -122, -36, -104, -40, -104, jaket, '#2b2745', 14); lengan(c, 20, -122, 36, -104, 40, -104, jaket, '#2b2745', 14);
  bentuk(c, 'M-24,-130 C-28,-108 -24,-88 -20,-74 Q0,-66 20,-74 C24,-88 28,-108 24,-130 Q0,-142 -24,-130Z', jaket, g3); isi(c, 'M24,-130 C28,-108 24,-88 20,-74 Q14,-71 6,-70 C14,-90 14,-112 10,-136Z', gelap(jaket, 0.28));
  if (patwal) { bentuk(c, 'M-22,-122 H22 L21,-96 H-21Z', '#d9f24a', 2.6); c.font = '700 10px "League Spartan", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = TINTA; c.fillText('PATWAL', 0, -108); }
  else if (tas) { bentuk(c, 'M-16,-124 Q0,-132 16,-124 L18,-88 Q0,-80 -18,-88Z', tas, 2.8); tinta(c, 'M-14,-104 H14', 2.4, gelap(tas, 0.5)); }
  bentuk(c, 'M-25,-156 C-27,-186 27,-186 25,-156 C24,-142 16,-134 0,-134 C-16,-134 -24,-142 -25,-156Z', helm, g3); isi(c, 'M25,-156 C24,-142 16,-134 0,-134 C10,-146 14,-164 8,-178 C20,-174 25,-166 25,-156Z', gelap(helm, 0.22)); isi(c, 'M-18,-162 C-18,-172 -10,-177 -4,-177 C-10,-170 -13,-164 -13,-156Z', 'rgba(255,255,255,.85)');
  if (patwal) { c.fillStyle = '#2f4fae'; c.fillRect(-24, -154, 48, 6); }
}
// motor dari samping, waktu berhenti melintang: pengendaranya menoleh dan marah
export function motorSamping(c, { cat = '#d93b49', jaket = '#2c6ead', helm = '#f4f6ff' } = {}, id = 'mas') {
  c.lineJoin = c.lineCap = 'round';
  for (const x of [-62, 62]) { bulat(c, x, -27, 27, 27, '#2b2745', 3.5); bulat(c, x, -27, 13, 13, '#c9cfe0', 3); }
  bentuk(c, 'M-86,-62 C-60,-74 -30,-72 -10,-66 L16,-44 L40,-48 L50,-88 L62,-86 L74,-48 L52,-44 L34,-26 H-34 L-52,-50Z', cat, 3.6); isi(c, 'M-34,-26 H34 L52,-44 L16,-42 L-40,-44Z', gelap(cat, 0.3)); bentuk(c, 'M-64,-72 Q-30,-86 2,-68 L-4,-62 H-60Z', '#1a1730', 3); bentuk(c, 'M66,-78 L82,-72 L76,-60 L64,-62Z', '#fff3b8', 3); tinta(c, 'M52,-90 L38,-104', 5);
  for (const [w, k] of [[21, TINTA], [16, '#3b4470']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(-28, -80); c.lineTo(8, -70); c.lineTo(0, -32); c.stroke(); } bulat(c, 5, -25, 13, 7, '#f4f2ff', 3);
  bentuk(c, 'M-46,-80 C-48,-110 -40,-130 -26,-136 Q-6,-140 2,-128 C4,-110 -4,-90 -12,-76Z', jaket, 3.4); lengan(c, -10, -122, 14, -108, 38, -104, jaket, TOKOH[id].kulit, 14);
  c.save(); c.translate(-14, -162); c.scale(0.33, 0.33); kepala(c, { ...TOKOH[id], gaya: 'mangkuk', rambut: '#3a2b55' }, 'marah', { toleh: 0.3 }); bentuk(c, 'M-94,-6 C-108,-96 -62,-146 0,-146 C62,-146 108,-96 94,-6 L84,-12 C80,-40 70,-52 0,-54 C-70,-52 -80,-40 -84,-12Z', helm, 8); isi(c, 'M-70,-70 C-66,-106 -40,-124 -16,-128 C-40,-110 -50,-90 -52,-66Z', 'rgba(255,255,255,.8)'); c.restore();
}

// ===== barang yang dilempar =====
export function barang(c, jenis, r) { // r = jari-jari kira-kira
  c.save(); c.scale(r / 20, r / 20); c.lineJoin = c.lineCap = 'round';
  if (jenis === 'telur') { bentuk(c, 'M0,-24 C14,-20 19,0 16,10 C12,22 -12,22 -16,10 C-19,0 -14,-20 0,-24Z', '#fff6e4', 4); isi(c, 'M16,10 C12,22 -8,22 -14,14 C0,16 10,8 13,-8 C16,-2 17,4 16,10Z', '#e2c3b0'); }
  else if (jenis === 'tomat') { bulat(c, 0, 0, 20, 18, '#ea3a34', 4); bulat(c, -7, -6, 5, 4, '#ffb0a0'); bentuk(c, 'M-10,-16 L-2,-14 L0,-24 L4,-14 L12,-16 L6,-9 L-6,-9Z', '#3f9a4a', 2.5); }
  else if (jenis === 'sandal') { bentuk(c, 'M-26,0 C-28,-12 -10,-13 0,-10 C14,-14 28,-10 27,1 C26,12 12,10 0,6 C-14,11 -25,9 -26,0Z', '#3da5ff', 4); tinta(c, 'M16,-1 L3,-8 M16,-1 L4,5', 3.5, '#fff'); }
  c.restore();
}
