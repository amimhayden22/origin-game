// Panggung V2 (anime 2D) untuk Simulator Pejabat Konoha. Hanya menggambar: aturan mainnya tetap di src/lib/totot.js,
// dan cara pakainya sama dengan totot3d.js, yaitu gambar(s, input, dt) tiap frame dan hancur() saat ditutup.
import { bantu } from '../lib/tempo.js';
import { PI, TAU, TINTA, antara, buatKamera, jepit, kX, kZ, lukisBenda, mulus, pantul, pijar, poligon, tempelCap } from './kanvas.js';
import { TOKOH, WARGA, barang, busur, chibi, kedip, uratMarah } from './orang.js';
import { K1, KAWAL, LEBAR_M, TINGGI, UJUNG, capPatwal, modelUntuk, warnaStrobo } from './kendaraan.js';
import { aturHari, isiBalai, isiTepi, kabut, lukisLangit, lukisTanah, orang, siapkanLatar } from './latar.js';
import { CUTIN, HURUF, ISI, buatKelopak, buatPercik, garisFokus, kilau, komik, ledakan, lukisBalon, lukisCutIn, lukisHujan, ukurBalon } from './efek.js';

const susul = (o, n, ke, cepat, dt) => { const a = ((o.v[n] ?? 0) + cepat * 2 * (o[n] - ke)) * dt, e = Math.exp(-cepat * 2 * dt), b = o[n] - ke; o.v[n] = ((o.v[n] ?? 0) - cepat * 2 * a) * e; o[n] = ke + (b + a) * e; }; // redaman kritis: mulai dan berhenti pelan
const pegas = (o, ke, cepat, redam, dt) => { for (let sisa = dt; sisa > 0; sisa -= 1 / 120) { const h = Math.min(sisa, 1 / 120); o.v += (cepat * cepat * (ke - o.x) - 2 * redam * cepat * o.v) * h; o.x += o.v * h; } return o.x; };
const BUNYI = { telur: 'CEPLOK!', tomat: 'PLOK!', sandal: 'PLAK!', air: 'BYUR!' }, WARNA_BARANG = { telur: '#ffd45e', tomat: '#e8342f', sandal: '#3da5ff', air: '#8fd8ff' };

export function buatPanggungAnime(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false }), kam = buatKamera(), patwalS = capPatwal(), kelopak = buatKelopak(), percik = buatPercik(); siapkanLatar();
  let w = 0, h = 0, dpr = 1, lama = 0, hit = -60, wk = 0, hari = 0, hujanK = 0, basah = 0, gulirL = 0, putar = 0, awal = true, goncang = 0, layarL = '', sirineK = 0, vx = 0, xk = 0;
  const K = { y: 5.4, z: 15.5, f: 600, hx: 0, hy: 0, v: {} }, pos = { v: 0, k: 0, p: [0, 0], put: 0, or: 0, zp: [-6, -7.4], op: [0, 0] };
  const naik = { x: 0, v: 0 }, atap = { x: 0, v: 0 }; let toleh = 0, lamaDada = 0, lamaNoda = 0, nodaT = '', lamaAsasin = 0;
  let kenaL = 0, hindarL = 0, klaksonL = 0, dadaL = 0, asasinL = null, cegatL = null, pacuL = 0, santunL = 0, tibaL = 0, totT = 0, totKe = 0, cut = null, pesan = { teks: '', t: 0 };
  let efek = [], hudBawah = 0, hitHud = 0, raporTampil = false; const balon = new Map(), sopir = { q: 0, f: 0 };
  let tenang = bantu.tenang;

  function ukuran() {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return false;
    if (W !== w || H !== h) { w = W; h = H; dpr = Math.min(devicePixelRatio || 1, 2); pasang(); awal = true; hit = -30; } return true;
  }
  function pasang() { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.rapat = dpr; }
  function ringankan(dt) { // kalau perangkatnya kewalahan, kecilkan resolusinya sedikit demi sedikit
    if (dt <= 0 || dt > 200 || ++hit <= 0) return; lama += dt; if (hit < 50) return; const rata = lama / hit; lama = hit = 0; if (rata > 21 && dpr > 1) { dpr = Math.max(1, dpr * 0.84); pasang(); hit = -20; }
  }
  const mulaiCut = (jenis) => { if (cut && cut.jenis === 'asasin' && cut.t < 0.5 && jenis !== 'telur') return; cut = { jenis, t: 0 }; };
  const suaraKomik = (teks, x, y, px, o = {}) => { efek.push({ teks, x, y, px, t: 0, lama: 0.75, putar: -0.1, ...o }); if (efek.length > 7) efek.shift(); };

  // ===== kamera =====
  function aturKamera(s, dt, main) {
    const tegak = w / h < 1, dekat = s.lalu.some((k) => k.cegat?.fase === 'cegat') && !tenang ? 1 : 0; let y, z, f, hx = w / 2, hy;
    if (tegak) { y = 7.6; z = 16.8; f = Math.min(h * 0.92, (w * 0.5 * z) / 6.1); hy = h * 0.29; } else { y = 5.3; z = 15.4; f = h * 1.02; hy = h * 0.29; }
    if (!main) { if (tegak) { y = 4; z = 15; hy = h * (h < 640 ? 0.07 : 0.2); f = (w * 0.5 * z) / 6.3; } /* mobilnya naik ke atas panel */ else { y = 3.9; z = 12; hx = w * 0.69; hy = h * 0.34; f = h * 1.06; } }
    else if (naik.x > 0.05 && !tenang) z -= naik.x * 0.9; if (main) { z -= dekat * 1.4; y -= dekat * 0.5; }
    if (awal) { Object.assign(K, { y, z, f, hx, hy, v: {} }); xk = pos.v; } else for (const [n, ke] of Object.entries({ y, z, f, hx, hy })) susul(K, n, ke, 3.6, dt || 0.001);
    xk += (pos.v - xk) * (1 - Math.exp(-5 * dt)); if (s.benturan) { if (!tenang) goncang = Math.max(goncang, s.benturan); s.benturan = 0; } goncang *= Math.exp(-6 * dt);
    const g = goncang * 9; Object.assign(kam, { x: xk * 0.86, y: K.y, z: K.z, f: K.f, hx: K.hx + Math.sin(wk * 61) * g, hy: K.hy + Math.sin(wk * 73) * g * 0.7 });
    // jalannya berkelok pelan di kejauhan; diluruskan menjelang Balai Warga
    const lurus = tenang || !main || s.tiba || (s.gerbang !== null && s.gerbang - s.gulir < 2600) ? 0 : 1, m = s.gulir / 10, mau = lurus * (Math.sin(m * 0.0061) * 0.55 + Math.sin(m * 0.0137 + 2) * 0.45) * 0.00068; kam.lengkung += (mau - kam.lengkung) * Math.min(1, dt * 1.2);
  }

  // ===== iring-iringan =====
  function gambarK1(s, input, aktif, main) {
    const l = { x: pos.v, y: Math.sin(wk * 9) * 0.008, z: 0, hadap: pos.put, oleng: pos.or }, k = kam.skala(-2);
    ctx.fillStyle = 'rgba(38,22,78,.34)'; poligon(ctx, [kam.sx(pos.v - 1.15, 2.9), kam.sy(0, 2.9), kam.sx(pos.v - 1.15, -2.7), kam.sy(0, -2.7), kam.sx(pos.v + 1.15, -2.7), kam.sy(0, -2.7), kam.sx(pos.v + 1.15, 2.9), kam.sy(0, 2.9)]); ctx.fill();
    for (const q of [-1, 1]) { const x = kam.sx(pos.v + q * 0.98, -2.2), y = kam.sy(0.95, -2.2), t = k * 0.62, o = Math.sin(wk * 14 + q) * k * 0.03, L = k * 0.34 * q, H = k * 0.11; ctx.strokeStyle = TINTA; ctx.lineWidth = Math.max(1.4, k * 0.05); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - t); ctx.stroke(); poligon(ctx, [x, y - t, x + L, y - t + o, x + L, y - t + H * 2 + o, x, y - t + H * 2]); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill(); poligon(ctx, [x, y - t, x + L, y - t + o, x + L, y - t + H + o, x, y - t + H]); ctx.fillStyle = '#e8303f'; ctx.fill(); }
    lukisBenda(ctx, kam, K1.bagian, l);
    const n = jepit(naik.x, 0, 1.12); if (atap.x > 0.02 || n > 0.02) { // atap kacanya terbuka, pejabat berdiri menghadap warga
      const lub = []; for (const [x, y, z] of K1.lubang) lub.push(kam.sx(pos.v + x * jepit(atap.x), z), kam.sy(y, z)); poligon(ctx, lub); ctx.fillStyle = '#14122a'; ctx.strokeStyle = TINTA; ctx.lineWidth = Math.max(1.5, k * 0.05); ctx.stroke(); ctx.fill();
      const z = 0.3, sk = kam.skala(z) * 0.0142, x = kam.sx(pos.v, z), y = kam.sy(1.5, z), kena = s.noda || nodaT, eks = kena ? (lamaNoda < 0.7 ? 'panik' : 'menyesal') : s.asasin && !s.asasin.sudah ? 'kaget' : 'ramah'; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, y + k * 0.1); ctx.clip(); ctx.translate(x, y + (38 + (1 - n) * 135) * sk); ctx.rotate(pos.or * 1.6 + jepit(vx * 3, -0.12, 0.12)); ctx.scale(sk, sk);
      const lam = Math.sin(wk * (tenang ? 5 : 11)); chibi(ctx, 'pejabat', { pose: kena ? 'pinggang' : 'dada', ekspresi: eks, toleh, ayun: lam, noda: kena, kaki: false, kedipan: kedip(wk) }); ctx.restore();
      if (kena && (nodaT !== 'sandal' || lamaNoda < 0.5) && !tenang) for (let i = 0; i < 3; i++) { const a = wk * 4 + (i * TAU) / 3; kilau(ctx, x + Math.cos(a) * 62 * sk, y + (-128 + Math.sin(a) * 14) * sk, 11 * sk, '#fff3a8'); }
    }
  }
  function sirineCahaya(x, y, z, aktif, lampu, fase, uk) { const f = Math.floor(wk * (tenang ? 1.6 : 5.8) + fase) % 2 === 0; if (aktif) lampu.push([x + (f ? -0.4 : 0.4), y, z, f ? '#ff3b52' : '#3b8bff', uk, 1]); return f; }

  // ===== asasin dan barang yang dilemparnya =====
  function gambarAsasin(a) {
    const x = kX(a.hx), z = kZ(a.hy), sk = kam.skala(z), lari = a.fase === 'kabur', masuk = pantul(lamaAsasin / 0.34), X = kam.sx(x, z), Y = kam.sy(0.15, z);
    if (!lari) { ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = Math.max(2, sk * 0.1); for (const q of [0.75, 1.1 + (tenang ? 0 : Math.sin(wk * 9) * 0.12)]) { ctx.beginPath(); ctx.ellipse(X, Y, sk * q, sk * q * 0.3, 0, 0, TAU); ctx.stroke(); } }
    ctx.save(); ctx.translate(X, Y - (lari ? Math.abs(Math.sin(wk * 13)) * sk * 0.12 : Math.sin(PI * jepit(lamaAsasin / 0.34)) * sk * 0.5)); ctx.scale(sk * 0.0235 * masuk * (a.sisi > 0 ? -1 : 1) * (lari ? -1 : 1), sk * 0.0235 * masuk);
    chibi(ctx, 'asasin', { pose: lari ? 'lari' : a.jenis === 'air' ? 'bidik' : a.fase === 'lempar' ? 'tunjuk' : 'lempar', ekspresi: 'jahil', ayun: Math.sin(wk * 9), langkah: lari ? Math.sin(wk * 15) : 0 });
    if (a.fase === 'incar' && a.jenis !== 'air') { ctx.translate(36, -158); barang(ctx, a.jenis, 17); } if (a.jenis === 'air' && !lari) { ctx.fillStyle = '#ff8a3c'; ctx.strokeStyle = TINTA; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(4, -112, 46, 15, 4); ctx.roundRect(8, -100, 12, 18, 4); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#7fd4ff'; ctx.fillRect(12, -122, 18, 11); } ctx.restore();
    if (!lari) komik(ctx, '!', X, Y - sk * 5, Math.max(26, sk * 1.5), { warna: '#ff4d5e', putar: 0.08, besar: tenang ? 1 : 1 + Math.sin(wk * 10) * 0.12 });
  }
  function gambarPeluru(s, a) {
    const q = Math.max(0, a.p - (1 - (s.alfa ?? 1)) / a.terbang), x0 = kX(a.dari.x), z0 = kZ(a.dari.y), titik = (t) => { const x = antara(x0, pos.v, t), z = antara(z0, 0.3, t), y = antara(2.4, 3, t) + 4 * t * (1 - t) * a.lengkung; return z > kam.z - 2 ? null : [kam.sx(x, z), kam.sy(y, z), kam.skala(z)]; };
    if (a.jenis === 'air') { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const [l, k] of [[0.42, TINTA], [0.3, '#5ab8f5'], [0.12, '#e8f8ff']]) for (let i = 0; i < 12; i++) { const A = titik(jepit(q - 0.8 + (i / 12) * 0.8, 0, 1.05)), B = titik(jepit(q - 0.8 + ((i + 1) / 12) * 0.8, 0, 1.05)); if (!A || !B) continue; ctx.strokeStyle = k; ctx.lineWidth = B[2] * l; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); } return; }
    const p = titik(q); if (!p) return; for (let i = 1; i < 5; i++) { const e = titik(Math.max(0, q - i * 0.045)); if (!e) continue; ctx.globalAlpha = 0.34 - i * 0.07; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e[0], e[1], e[2] * 0.26, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(wk * 12); barang(ctx, a.jenis, Math.max(9, p[2] * 0.34)); ctx.restore();
  }

  // ===== kendaraan warga =====
  function gambarKendaraan(k, m, x, z, s, dt) {
    const sk = kam.skala(z), L = LEBAR_M[k.jenis] / 2 + 0.08, U = UJUNG[k.jenis], ht = m.hadap; ctx.globalAlpha = jepit((z + 168) / 22);
    const c = Math.cos(ht), sn = Math.sin(ht), sudut = [[-L, U], [-L, -U], [L, -U], [L, U]].flatMap(([a, b]) => { const px = x + a * c + b * sn, pz = z - a * sn + b * c; return [kam.sx(px, pz), kam.sy(0, pz)]; }); ctx.fillStyle = 'rgba(38,22,78,.32)'; poligon(ctx, sudut); ctx.fill();
    if (m.motor) { const y = kam.sy(0, z + (Math.abs(ht) > 0.45 ? 0 : 0.7)); if (Math.abs(ht) > 0.45) tempelCap(ctx, m.samping, kam.sx(x, z), y, sk, ht > 0, m.goyang.x); else tempelCap(ctx, m.motor, kam.sx(x, z), y, sk * 1.04, false, m.goyang.x + jepit((k.vx || 0) * 0.05, -0.2, 0.2)); }
    else lukisBenda(ctx, kam, m.bagian, { x, z, y: 0, hadap: ht, oleng: m.goyang.x }, { detail: z > -70 });
    if ((k.marah || 0) > s.tick && s.screen === 'PLAYING' && z < 9) { const T = TINGGI[k.jenis], r = Math.max(9, sk * 0.42) * (tenang ? 1 : 1 + Math.sin(wk * 9) * 0.12), X = kam.sx(x + L * 0.95, z), Y = kam.sy(T, z); ctx.save(); ctx.translate(X, Y); uratMarah(ctx, r); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  function gambarSopir(k, m, dt) { // sopir yang mencegat turun dan ngomel di depan patwal
    const d = k.cegat.diam, q = d < 220 ? mulus(d / 80) : 1 - mulus((d - 220) / 85); if (q < 0.03) return null; const x0 = kX(k.x), z0 = kZ(k.y), sisi = m.hadap < 0 ? 1 : -1, x = antara(x0 + sisi * 1.5, pos.v + 0.1, mulus(q)), z = antara(z0 + 0.4, -10.4, mulus(q)); sopir.f += Math.abs(q - sopir.q) * 40; const jalan = Math.abs(q - sopir.q) > 0.0005; sopir.q = q;
    const luluh = k.cegat.luluh; return { x, z, gambar: () => { const sk = kam.skala(z) * 0.0135; ctx.fillStyle = 'rgba(38,22,78,.32)'; ctx.beginPath(); ctx.ellipse(kam.sx(x, z), kam.sy(0, z), sk * 34, sk * 10, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(kam.sx(x, z), kam.sy(0, z)); ctx.scale(sk, sk); chibi(ctx, m.n % 2 ? 'mas' : 'bapak', { pose: jalan ? 'santai' : luluh ? 'dada' : Math.sin(wk * 1.7) > 0 ? 'tunjuk' : 'pinggang', ekspresi: luluh ? 'senyum' : 'marah', langkah: jalan ? Math.sin(sopir.f) : 0, ayun: Math.sin(wk * 10) }); ctx.restore(); } };
  }
  function gambarPetir(e, z) {
    const x = kam.sx(kX(e.x), z), sk = kam.skala(z), y = kam.sy(1.35 + (tenang ? 0 : Math.sin(wk * 4) * 0.14), z), r = Math.max(7, sk * 0.72); ctx.fillStyle = 'rgba(38,22,78,.25)'; ctx.beginPath(); ctx.ellipse(x, kam.sy(0, z), r * 0.8, r * 0.24, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(x, y); ctx.save(); ctx.rotate(tenang ? 0 : wk * 0.8); ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.14) * r * 1.9, Math.sin(a - 0.14) * r * 1.9); ctx.lineTo(Math.cos(a + 0.14) * r * 1.9, Math.sin(a + 0.14) * r * 1.9); } ctx.fill(); ctx.restore();
    ctx.scale((r / 11) * Math.cos(tenang ? 0 : Math.sin(wk * 2.6) * 0.5), r / 11); ctx.lineJoin = 'round'; poligon(ctx, [4, -13, -8, 2, -1, 2, -4, 13, 8, -3, 1, -3]); ctx.strokeStyle = TINTA; ctx.lineWidth = 4.6; ctx.stroke(); ctx.fillStyle = '#ffd23c'; ctx.fill(); poligon(ctx, [3, -10, -5, 0.6, -1.5, 0.6, 1, -4]); ctx.fillStyle = '#fff6c0'; ctx.fill(); ctx.restore();
  }

  // ===== balon ucapan waktu main =====
  function gambarBalon(s, dt, sopirP) {
    const ada = new Set(s.screen === 'PLAYING' || s.screen === 'PAUSED' ? s.celoteh : []); for (const c of balon.keys()) if (!ada.has(c)) balon.delete(c); if (!ada.size) return;
    const akar = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, px = akar * (w < 520 ? 0.9 : 1), petak = [], atas = Math.max(hudBawah + 8, cut ? hudBawah + (w / h < 1 ? 26 : 20) + Math.min(h * (w / h < 1 ? 0.17 : 0.2), 150) * 1.18 : pesan.t > 0 ? pesan.bawah ?? 0 : 0);
    for (const c of ada) {
      let b = balon.get(c); if (!b) balon.set(c, (b = { ...ukurBalon(ctx, c.teks, px, Math.min(230, w * 0.5)), t: 0 })); b.t += dt; const q = c.k, z = sopirP && q === sopirP.k ? sopirP.z : kZ(q.y), x = sopirP && q === sopirP.k ? sopirP.x : kX(q.x), T = sopirP && q === sopirP.k ? 2.6 : TINGGI[q.jenisBalon || q.jenis] ?? 2; if (z > kam.z - 2.5) continue;
      const tx = kam.sx(x, z), ty = kam.sy(T, z); let bx = jepit(tx - b.l / 2, 10, w - b.l - 10), by = jepit(ty - b.h - px * 1.5, atas + 6, Math.max(atas + 6, h - b.h - 130));
      for (const p of petak) if (bx < p.x + p.l + 6 && bx + b.l + 6 > p.x && by < p.y + p.h + 8 && by + b.h + 8 > p.y) by = p.y + p.h + 14; petak.push({ x: bx, y: by, l: b.l, h: b.h });
      if (b.x === undefined) { b.x = bx; b.y = by; } else { const e = 1 - Math.exp(-14 * dt); b.x += (bx - b.x) * e; b.y += (by - b.y) * e; }
      const jenis = c.siapa === 'awas' ? 'awas' : c.siapa === 'asasin' ? 'asasin' : c.siapa === 'pejabat' ? 'pejabat' : c.baik ? 'baik' : 'marah'; lukisBalon(ctx, b, b.x, b.y, tx, ty, jenis, { besar: tenang ? 1 : pantul(b.t / 0.22), alfa: c.t < 18 ? c.t / 18 : 1 });
      if (c.baik && !tenang) for (let i = 0; i < 3; i++) kilau(ctx, b.x + b.l * (0.05 + i * 0.45), b.y + (i % 2 ? b.h : 0), px * (0.35 + 0.25 * Math.sin(wk * 5 + i * 2)), '#ffe45e');
    }
  }

  // ===== akhir permainan: percakapan bergaya visual novel =====
  let ucap = { c: null, t: 0 }, warganya = 'ibu', akhirT = 0;
  function gambarAkhir(s, dt) {
    const sampai = s.screen === 'SAMPAI', tegak = w / h < 1; akhirT += dt; const buka = mulus(akhirT / 0.55), akar = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, c = s.celoteh.at(-1) ?? null;
    if (c !== ucap.c) { ucap = { c, t: 0 }; if (c && c.siapa === 'warga') { const d = c.k.x - s.x; warganya = d > 0 ? (sampai ? 'bapak' : 'mas') : d < -38 ? (sampai ? 'mbak' : 'ibu') : 'bapak'; } } ucap.t += dt;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sampai ? 'rgba(255,214,140,.25)' : 'rgba(40,20,90,.35)'); g.addColorStop(0.6, sampai ? 'rgba(255,170,150,.45)' : 'rgba(40,18,84,.62)'); g.addColorStop(1, 'rgba(24,14,60,.92)'); ctx.globalAlpha = buka; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    const kotakH = raporTampil ? 0 : Math.max(118, akar * 7.2), yK = h - 74 - kotakH, dasar = raporTampil && !tegak ? h + 30 : raporTampil ? h * 0.52 : yK + 46, k = Math.min((w * (tegak ? 0.56 : 0.34)) / 300, (dasar - hudAtas()) / 520), bicara = c?.siapa ?? '';
    // kerumunan warga di belakang
    const n = Math.max(7, Math.round(w / 88)), ks = Math.min(h * 0.17, 128) / 1.95; for (let i = 0; i < n; i++) { const id = WARGA[(i * 3 + 1) % WARGA.length], lompat = tenang ? 0 : Math.abs(Math.sin(wk * (sampai ? 5 : 3.4) + i * 1.3)) * 7, x = ((i + 0.5) / n) * w, y = dasar - k * 120 + (i % 2) * 14 + (1 - pantul((akhirT - 0.2 - i * 0.04) / 0.4)) * 160; tempelCap(ctx, orang(id, sampai ? 'sorak' + ((wk * 4 + i) & 1) : 'marah'), x, y - lompat, ks, i % 2 === 0);
      if (!sampai && i % 3 === 1) { const px = Math.max(11, ks * 0.2), t = ['JALAN KITA!', 'ANTRE DONG', 'STOP TOT TOT'][((i / 3) | 0) % 3]; ctx.save(); ctx.translate(x + ks * 0.5, y - lompat - ks * 2.35); ctx.rotate(Math.sin(wk * 3 + i) * 0.06 + 0.05); ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = TINTA; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, ks * 1.1); ctx.stroke(); ctx.beginPath(); ctx.rect(-px * 3.5, -px * 1.2, px * 7, px * 2.2); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#d8303f'; ctx.font = `700 ${px}px ${HURUF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, 0, 0, px * 6.4); ctx.restore(); } }
    const tokoh = (id, x, arah, eks, aktif, tunda, o = {}) => { const m = pantul((akhirT - tunda) / 0.5), b = k * (aktif ? 1.05 : 0.97), loncat = aktif && !tenang ? Math.abs(Math.sin(Math.min(ucap.t * 9, PI))) * 12 : 0; ctx.save(); ctx.translate(x + arah * (1 - m) * w * 0.4, dasar - 360 * b - loncat); ctx.scale(b, b); busur(ctx, TOKOH[id], eks, { kedipan: kedip(wk, arah), toleh: -arah * 0.7, ...o }); ctx.restore(); };
    const maaf = !sampai && bicara === 'pejabat';
    const dua = [() => tokoh('pejabat', w * (tegak ? 0.73 : 0.8), 1, sampai ? 'ramah' : maaf ? 'menyesal' : 'panik', bicara === 'pejabat', 0.25, { lambai: sampai && bicara === 'pejabat' ? Math.sin(wk * 7) : null }),
      () => tokoh(warganya, w * (tegak ? 0.27 : 0.2), -1, sampai ? 'ramah' : maaf ? 'kesal' : 'marah', bicara === 'warga', 0.1, { kepal: !sampai && bicara === 'warga' ? Math.sin(wk * 9) : null })];
    if (bicara === 'pejabat') dua.reverse(); for (const g of dua) g(); // yang sedang bicara digambar paling depan
    if (akhirT < 1.5 || !tegak || !raporTampil) komik(ctx, sampai ? 'SAMPAI!' : 'STOP!', w / 2, Math.max(hudAtas() + 26, h * 0.12), Math.min(w * 0.15, 84), { warna: sampai ? '#ffe45e' : '#ff4d5e', besar: pantul((akhirT - 0.15) / 0.3) });
    if (sampai && !tenang && Math.random() < 0.3 && akhirT < 9) percik.sebar(Math.random() * w, -10, 2, { warna: ['#ff6a86', '#ffd45e', '#5ab8f5', '#7fdc74'], jenis: 'kertas', laju: 60, naik: -40, r: 11, lama: 2.6 });
    if (raporTampil || !c) return;
    // kotak percakapan
    const L = Math.min(w - 24, 780), x = (w - L) / 2, siapa = c.siapa === 'pejabat' ? TOKOH.pejabat : TOKOH[warganya], px = akar * (w < 520 ? 1.08 : 1.25), m = mulus(akhirT / 0.4); ctx.save(); ctx.globalAlpha = m; ctx.beginPath(); ctx.roundRect(x, yK, L, kotakH, 18); ctx.strokeStyle = TINTA; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = 'rgba(30,24,72,.95)'; ctx.fill();
    ctx.font = `700 ${px * 0.95}px ${ISI}`; const nl = ctx.measureText(siapa.nama).width + 36, nx = c.siapa === 'pejabat' ? x + L - nl - 20 : x + 20; poligon(ctx, [nx + 8, yK - 18, nx + nl + 8, yK - 18, nx + nl - 8, yK + 16, nx - 8, yK + 16]); ctx.fillStyle = c.siapa === 'pejabat' ? '#e4404d' : '#ffd45e'; ctx.strokeStyle = TINTA; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill(); ctx.fillStyle = c.siapa === 'pejabat' ? '#fff' : TINTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(siapa.nama, nx + nl / 2, yK - 0.5);
    const u = ukurBalon(ctx, c.teks, px * 1.12, L - 56); let sisa = tenang ? 999 : Math.floor(ucap.t * 34); ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `700 ${px * 1.12}px ${ISI}`; u.baris.forEach((b, i) => { ctx.fillText(b.slice(0, Math.max(0, sisa)), x + 28, yK + 48 + i * px * 1.5); sisa -= b.length; });
    if (sisa > 0) { const y = yK + kotakH - 20 + (tenang ? 0 : Math.sin(wk * 6) * 3); poligon(ctx, [x + L - 38, y - 6, x + L - 22, y - 6, x + L - 30, y + 5]); ctx.fillStyle = '#ffd45e'; ctx.fill(); } ctx.restore();
  }
  const hudAtas = () => 14;

  // ===== gambar satu frame =====
  function gambar(s, input, dtMs) {
    if (!ukuran()) return; ringankan(dtMs); tenang = bantu.tenang; const jeda = s.screen === 'PAUSED', dt = jeda ? 0 : Math.min(dtMs, 50) / 1000, main = s.screen !== 'MENU', akhir = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI'; wk += dt;
    if (main !== (layarL !== 'MENU') || (layarL && akhir !== (layarL === 'GAMEOVER' || layarL === 'SAMPAI') && !akhir)) { awal = true; efek = []; percik.kosong(); cut = null; akhirT = 0; raporTampil = false; kenaL = s.kena; hindarL = s.hindar; santunL = s.santun; tibaL = 0; cegatL = asasinL = null; if (layarL) canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' }); } if (akhir && layarL === 'PLAYING') { akhirT = 0; ucap = { c: null, t: 0 }; cut = null; efek = []; } layarL = s.screen;
    const af = s.alfa ?? 1, halus = (a, b) => (a === undefined || Math.abs(b - a) > 40 ? b : a + (b - a) * af), gulir = halus(s.gl, s.gulir), m = gulir / 10, geser = awal ? 0 : jepit((gulir - gulirL) / 10, -3, 3); gulirL = gulir; const aktif = input.sirine && s.energi > 0 && s.screen === 'PLAYING';
    // hari: siang, senja mulai sekitar 700 m, malam mulai sekitar 2.900 m
    const mauHari = main ? mulus((s.jarak - 500) / 1500) + mulus((s.jarak - 2700) / 1300) : 0; hari = awal ? mauHari : hari + (mauHari - hari) * Math.min(1, dt * 1.5); hujanK += jepit((main && s.hujan ? 1 : 0) - hujanK, -dt / 1.4, dt / 1.4); basah = main ? jepit(basah + (s.hujan ? dt / 5 : -dt / 24)) : 0; if (!main) hujanK = 0; const P = aturHari(hari, mulus(hujanK));

    // iring-iringan, dengan jeda yang sama seperti di totot.js
    const x = kX(halus(s.xl, s.x)), lv = pos.v; pos.v = awal ? x : pos.v + (x - pos.v) * (1 - Math.pow(0.65, dt * 60)); vx = dt ? (pos.v - lv) / (dt * 60) : 0; pos.k = kX(halus(s.badan.kawal.xl, s.badan.kawal.x)); s.badan.patwal.forEach((b, i) => { const lama = pos.p[i]; pos.p[i] = kX(halus(b.xl, b.x)); if (dt) pos.op[i] += (jepit((pos.p[i] - lama) * 3.2, -0.3, 0.3) - pos.op[i]) * Math.min(1, dt * 9); });
    const e = 1 - Math.exp(-12 * dt); pos.put += (-vx * 1.1 - pos.put) * e; pos.or += (vx * 0.28 - pos.or) * e;
    const berdiri = s.dada > 0 || (!main && Math.sin(wk * 0.35) > -0.55); if (berdiri) { lamaDada += dt; } else lamaDada = 0; pegas(naik, berdiri ? 1 : 0, berdiri ? 8 : 13, berdiri ? 0.62 : 1, dt); pegas(atap, berdiri || naik.x > 0.1 ? 1 : 0, 15, 1, dt); if (s.noda) { nodaT = s.noda; lamaNoda += dt; } else if (naik.x < 0.05) { nodaT = ''; lamaNoda = 0; } else if (!nodaT) lamaNoda = 0;
    const mauToleh = s.asasin ? s.asasin.sisi * 0.9 : berdiri ? Math.sin(lamaDada * 1.5) * 0.95 : 0; toleh += (mauToleh - toleh) * Math.min(1, dt * 7);
    aturKamera(s, dt, main); awal = false; putar -= kam.lengkung * geser * 16000 * (h / 620); if (++hitHud % 20 === 1 || (!hudBawah && s.screen === 'PLAYING')) { const q = canvas.parentElement?.querySelector('.hudk'); hudBawah = q ? q.offsetTop + q.offsetHeight : 0; }

    kejadian(s, input, aktif, main);

    // ===== lukis =====
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingQuality = 'medium';
    const gerbang = s.gerbang === null ? null : -(s.gerbang - gulir) / 10; lukisLangit(ctx, w, kam.hy, wk, putar, tenang); lukisTanah(ctx, kam, w, h, m, gerbang !== null && gerbang > -300 ? gerbang : null, basah);
    const daftar = [], lampu = [], cahaya = P.lampu; const gb = gerbang !== null && gerbang > -260 ? gerbang : null; isiTepi(daftar, kam, m, gb, s, wk, lampu, tenang); isiBalai(daftar, kam, gb, mulus(halus(s.bukaL ?? 0, s.buka)), lampu, wk);
    let sopirP = null;
    for (const k of s.lalu) {
      if (k.libur) continue; const z = kZ(halus(k.yl, k.y)), xx = kX(halus(k.xl, k.x)); if (z < -168 || z + UJUNG[k.jenis] > kam.z - 1.6 || (gb !== null && z < gb + 2)) continue; const q = modelUntuk(k); q.hadap ??= 0; q.hadap += (-(k.vx || 0) * 0.07 + (k.belok || 0) - q.hadap) * Math.min(1, dt * 9); if (k.oleng) { q.goyang.v += k.oleng * (k.jenis === 'motor' ? 1.5 : 0.9); k.oleng = 0; } pegas(q.goyang, 0, 9.5, 0.17, dt);
      daftar.push({ z: z + (k.jenis === 'truk' ? 0.6 : 0), gambar: () => gambarKendaraan(k, q, xx, z, s, dt) });
      if (cahaya > 0.3 && z > -110) { const U = UJUNG[k.jenis]; if (k.jenis === 'motor') lampu.push([xx, 0.62, z + U, '#ff4a4a', 1.2, 0.8]); else for (const t of [-0.72, 0.72]) lampu.push([xx + t, 0.72, z + U, '#ff4a4a', 1.5, 0.75]); lampu.push([xx, 0.1, z - U - 3.4, '#ffeab0', k.jenis === 'motor' ? 3 : 5, 0.42, 0.3]); }
      if (k.cegat?.fase === 'cegat' && k.jenis !== 'motor' && s.screen === 'PLAYING') { const p = gambarSopir(k, q, dt); if (p) { sopirP = { k, x: p.x, z: p.z }; daftar.push({ z: p.z, gambar: p.gambar }); } }
    }
    for (const p of s.isi) { const z = kZ(halus(p.yl, p.y)); if (z > -150 && z < kam.z - 3) { daftar.push({ z, gambar: () => gambarPetir(p, z) }); if (cahaya > 0.2) lampu.push([kX(p.x), 1.35, z, '#ffd23c', 4, 0.9]); } }
    const a = s.asasin; if (a) { lamaAsasin += dt; a.hx = halus(a.xl, a.x); a.hy = halus(a.yl, a.y); const z = kZ(a.hy); if (z < kam.z - 3) daftar.push({ z, gambar: () => gambarAsasin(a) }); } else lamaAsasin = 0;
    const kedipS = aktif || !main, usai = akhir; daftar.push({ z: 0, gambar: () => gambarK1(s, input, aktif, main) });
    s.badan.patwal.forEach((b, i) => { const jaga = s.tiba === 2 ? mulus((Math.abs(pos.p[i]) - 1.7) / 3.3) : 0, z = (i ? -7.4 : -6) - jaga * 4.4 + (s.tiba === 2 && gerbang !== null ? Math.max(0, gerbang + 19) : 0) + Math.sin(wk * 1.3 + i * 2) * 0.22 * Math.min(1, s.kec / 1.2); if (z > kam.z - 3) return; daftar.push({ z, gambar: () => { const sk = kam.skala(z), X = kam.sx(pos.p[i], z), Y = kam.sy(0, z + 0.7); ctx.fillStyle = 'rgba(38,22,78,.3)'; ctx.beginPath(); ctx.ellipse(X, Y - sk * 0.05, sk * 0.5, sk * 0.17, 0, 0, TAU); ctx.fill(); tempelCap(ctx, patwalS, X, Y, sk * 1.06, false, pos.op[i] + Math.sin(wk * 2 + i) * 0.012); } }); const f = sirineCahaya(pos.p[i], 0.75, z + 0.9, kedipS, lampu, i, 2.6); if (kedipS) lampu.push([pos.p[i], 0.05, z + 1, f ? '#ff3b52' : '#3b8bff', 5, 0.4, 0.3]); });
    const fk = Math.floor(wk * (tenang ? 1.6 : 5.8)) % 2 === 0; warnaStrobo(fk, kedipS); daftar.push({ z: 6.3, gambar: () => { if (6.3 + 2.4 > kam.z - 0.8) return; const l = { x: pos.k, y: 0, z: 6.3, hadap: -(x - pos.k) * 0.05 }; ctx.fillStyle = 'rgba(38,22,78,.34)'; poligon(ctx, [kam.sx(pos.k - 1.05, 8.7), kam.sy(0, 8.7), kam.sx(pos.k - 1.05, 3.9), kam.sy(0, 3.9), kam.sx(pos.k + 1.05, 3.9), kam.sy(0, 3.9), kam.sx(pos.k + 1.05, 8.7), kam.sy(0, 8.7)]); ctx.fill(); lukisBenda(ctx, kam, [...KAWAL.bagian, KAWAL.lampu], l); } });
    if (kedipS) { lampu.push([pos.k + (fk ? -0.36 : 0.36), 1.76, 6.7, fk ? '#ff3b52' : '#3b8bff', 3.4, 1], [pos.k + (fk ? -2.6 : 2.6), 0.05, 4, fk ? '#ff3b52' : '#3b8bff', 9, 0.42, 0.34]); }
    if (cahaya > 0.2) { for (const t of [-0.74, 0.74]) lampu.push([pos.v + t, 0.76, 2.7, '#ff4a4a', 1.6, 0.8]); lampu.push([pos.v, 0.1, -8, '#fff0c0', 8, 0.5, 0.34]); }

    daftar.sort((p, q) => p.z - q.z); let lap = 0; const KAB = [[-95, 0.42, 0.1], [-52, 0.22, 0.13]]; for (const d of daftar) { while (lap < 2 && d.z > KAB[lap][0]) { kabut(ctx, kam, w, KAB[lap][1] * (0.8 + 0.5 * hujanK), KAB[lap][2]); lap++; } d.gambar(ctx); }
    if (a?.dari) gambarPeluru(s, a);
    if (P.rona !== 'rgb(255,255,255)') { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = P.rona; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; }
    if (lampu.length) { ctx.globalCompositeOperation = 'lighter'; const kuat = jepit(0.35 + cahaya); for (const [lx, ly, lz, c, uk, al, gepeng] of lampu) { if (lz > kam.z - 2) continue; const r = (kam.skala(lz) * uk) / 2, X = kam.sx(lx, lz), Y = kam.sy(ly, lz); if (r < 1.5 || X < -r || X > w + r) continue; ctx.globalAlpha = al * kuat; ctx.drawImage(pijar(c), X - r, Y - r * (gepeng ?? 1), r * 2, r * 2 * (gepeng ?? 1)); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    kelopak(ctx, kam, dt, geser, wk, tenang ? 0 : (1 - hujanK) * (0.95 - P.malam * 0.35)); if (hujanK > 0.02) lukisHujan(ctx, w, h, kam.hy, hujanK, wk, s.kec / 4, tenang);

    // garis kecepatan dan cahaya sirine di tepi layar
    sirineK += ((aktif ? 1 : s.pacu > 0 ? 0.45 : 0) - sirineK) * Math.min(1, dt * 7); if (!tenang && !akhir) garisFokus(ctx, w, h, kam.sx(pos.v, -30), kam.hy + 20, sirineK * 0.62, Math.floor(wk * 14), '#ffffff', 0.6);
    if (aktif) for (const q of [0, 1]) { const on = fk === (q === 0), c = q ? '59,139,255' : '255,59,82', g = ctx.createLinearGradient(q ? w : 0, 0, q ? w - w * 0.2 : w * 0.2, 0); g.addColorStop(0, `rgba(${c},${on ? 0.42 : 0.12})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(q ? w * 0.8 : 0, 0, w * 0.2 + 1, h); }
    if (s.screen === 'PLAYING' && s.protes >= 55) { const k = ((s.protes - 55) / 45) * (tenang ? 0.8 : 0.75 + 0.25 * Math.sin(wk * 4)), g = ctx.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * 0.42, w / 2, h * 0.5, Math.hypot(w, h) * 0.56); g.addColorStop(0, 'rgba(120,10,50,0)'); g.addColorStop(1, `rgba(150,10,50,${0.25 + 0.4 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    if (akhir) gambarAkhir(s, dt); else akhirT = 0; percik.lukis(ctx, dt);
    if (!akhir) { for (const q of efek) { q.t += dt; const p = q.t / q.lama; if (q.ledak) ledakan(ctx, q.x, q.y, q.ledak * pantul(q.t / 0.14) * (1 - mulus((p - 0.6) / 0.4)), '#fff36b', 3); komik(ctx, q.teks, q.x + (q.dx ?? 0) * p, q.y - p * (q.naik ?? 26), q.px, { putar: q.putar, warna: q.warna, besar: tenang ? 1 : pantul(q.t / 0.16), alfa: 1 - mulus((p - 0.65) / 0.35) }); } efek = efek.filter((q) => q.t < q.lama); gambarBalon(s, dt, sopirP); gambarPesan(s, dt); }
  }

  // tulisan efek, cut-in, dan percikan muncul dari perubahan keadaan permainan
  function kejadian(s, input, aktif, main) {
    if (s.screen !== 'PLAYING') { dadaL = s.dada; klaksonL = s.klakson; pacuL = s.pacu; return; } const X = kam.sx(pos.v, 0), Y = kam.sy(1.6, 0), px = Math.min(w * 0.105, 56);
    if (s.dada > 0 && dadaL <= 0) mulaiCut(s.rawan >= 60 ? 'bosan' : 'dada'); dadaL = s.dada;
    if (s.asasin && s.asasin !== asasinL) mulaiCut('asasin'); asasinL = s.asasin;
    if (s.kena > kenaL) { const j = s.noda || 'telur', y = kam.sy(3.4, 0.3); mulaiCut(j); suaraKomik(BUNYI[j], X + (w < 520 ? w * 0.27 : 170), kam.sy(1.2, 0.3), px * 1.1, { warna: WARNA_BARANG[j], putar: 0.1, lama: 1, ledak: px * 0.9 }); percik.sebar(X, y, 26, { warna: j === 'telur' ? ['#fffdf2', '#ffc62e'] : j === 'sandal' ? ['#fff', '#ffe45e'] : [WARNA_BARANG[j], '#fff'], r: 8 }); lamaNoda = 0; } kenaL = s.kena;
    if (s.hindar > hindarL) suaraKomik('WUSS!', X + px, Y - px * 1.4, px, { warna: '#8fe0ff', dx: 40 }); hindarL = s.hindar;
    if (s.klakson > 0 && klaksonL <= 0) suaraKomik('TIN TIN!', kam.sx(pos.v, -4), kam.sy(1.8, -5) - px * 0.6, px, { warna: '#8fe0ff', putar: -0.06 }); klaksonL = s.klakson;
    if (s.benturan) { const k = s.lalu.filter((q) => q.kebal > s.tick + 85).sort((p, q) => q.kebal - p.kebal)[0], bx = k ? kam.sx((kX(k.x) + pos.v) / 2, Math.min(4, kZ(k.y))) : X, by = k ? kam.sy(1.2, Math.min(4, kZ(k.y))) : Y; if (!s.noda) suaraKomik(['DUAK!', 'BRAK!', 'GUBRAK!'][s.senggolan % 3], jepit(bx, px * 1.8, w - px * 1.8), Math.min(by, h - 170) - 10, px * 1.05, { warna: '#ff6a4d', ledak: px * 1.05, putar: 0.08 }); percik.sebar(bx, by, 10, { warna: ['#fff36b', '#fff'], jenis: 'kilau', r: 12, laju: 300 }); }
    if (aktif) { totT -= 1; if (totT <= 0) { totT = 30; totKe++; const q = totKe % 2 ? -1 : 1; suaraKomik('TOT!', jepit(X + q * Math.min(w * 0.3, 210), px * 1.4, w - px * 1.4), Y - 6 + (totKe % 3) * 14, px * 1.15, { warna: q < 0 ? '#ff6b7c' : '#6fb4ff', putar: q * 0.16, dx: q * 46, naik: 50, lama: 0.62 }); } } else totT = 0;
    if (s.pacu > pacuL) { percik.sebar(X, Y, 22, { warna: ['#ffe45e', '#fff'], jenis: 'kilau', r: 15, laju: 340 }); suaraKomik('CLING!', X, Y - px, px, { warna: '#ffe45e' }); } pacuL = s.pacu;
    if (s.santun > santunL && !tenang) percik.sebar(X, Y + 10, 6, { warna: ['#ffd0e2', '#fff'], jenis: 'kilau', r: 9, laju: 150 }); santunL = s.santun;
    const c = s.lalu.find((k) => k.cegat?.fase === 'cegat') ?? null; if (c && c !== cegatL) mulaiCut('cegat'); cegatL = c; if (s.tiba && !tibaL) mulaiCut('balai'); tibaL = s.tiba;
  }
  function gambarPesan(s, dt) {
    if (cut) { cut.t += dt; if (cut.t > CUTIN[cut.jenis].lama) cut = null; } const tegak = w / h < 1; if (s.screen === 'MENU') { cut = null; return; }
    if (cut) { lukisCutIn(ctx, w, hudBawah + (tegak ? 26 : 20), Math.min(h * (tegak ? 0.17 : 0.2), 150), cut.jenis, cut.t, wk, tenang); pesan.t = 0; pesan.teks = s.teks; return; }
    if (s.teksT <= 0) { pesan.t = 0; pesan.teks = ''; return; } if (pesan.teks !== s.teks) { pesan.teks = s.teks; pesan.t = 0; } pesan.t += dt || 1e-6; const px = jepit(w * 0.062, 24, 40), y = hudBawah + px * 1.05; pesan.bawah = y + px * 0.8; komik(ctx, s.teks, w / 2, y, px, { putar: -0.02, warna: '#ffffff', besar: tenang ? 1 : pantul(pesan.t / 0.18), alfa: jepit(s.teksT / 10), muat: w - 40, luar: false });
  }
  return { gambar, rapor(v) { raporTampil = v; }, hancur() { balon.clear(); percik.kosong(); } };
}
