import { bantu } from './tempo.js';
import { buatSuaraHujan } from './hujan.js';
import { buatBunyi } from './bunyi.js';
import { buatSirine } from './sirine.js';
import { SUARA } from '../simulator/aset/suara/daftar.js';

// Simulator Pejabat Konoha: mobil pejabat plat K 1 dikawal patwal. Sirine bikin kendaraan menepi.
// `panggung` (opsional) = penggambar 3D dari totot3d.js; tanpa itu pakai gambar 2D.
export function buatTotot(canvas, ui = {}, panggung = null) {
  const ctx = panggung ? null : canvas?.getContext('2d');
  const W = 240, H = 320, HUD = 16, JALAN0 = 36, JALAN1 = 204, LAJUR = (JALAN1 - JALAN0) / 3;
  const pusat = (l) => JALAN0 + LAJUR * (l + 0.5);
  const bunyi = buatBunyi();
  const sirine = buatSirine(SUARA.sirine);
  const latar = buatSirine(SUARA.latar, 0.16); // suara latar: sirine patwal di kejauhan
  let sirineBunyi = false, vLatar = 0.16;
  const JAUH = panggung ? 1500 : 90, LEWAT = panggung ? 430 : H + 80; // jarak muncul, batas lewat
  const input = { left: false, right: false, sirine: false };
  const s = { screen: 'MENU', tick: 0, gulir: 0, x: pusat(1), energi: 100, klakson: 0, kilat: 0, teks: '', teksT: 0, jarak: 0, kec: 1.4, pacu: 0, benturan: 0, protes: 0, senggolan: 0, santun: 0, sirineDetik: 0, nilai: 0, rekor: 0, akhirT: 0, alfa: 1, isi: [], celoteh: [], lalu: [], dada: 0, rawan: 0, sapa: 0, kena: 0, hindar: 0, larang: 0, noda: '', asasin: null };

  const JENIS = {
    mobil: { w: 24, h: 40, warna: ['#3f7fd0', '#c24e5b', '#4fae83', '#d9d9e6'] },
    angkot: { w: 26, h: 46, warna: ['#e8a33d'] },
    truk: { w: 30, h: 70, warna: ['#8d97ab'] },
    motor: { w: 10, h: 20, warna: ['#2b3350'] },
  };
  function kendaraan(lajur, y, jenis) {
    const j = JENIS[jenis];
    return { jenis, lajur, x: pusat(lajur), tx: pusat(lajur), y, v: 0.9 + Math.random() * 0.5, w: j.w, h: j.h, warna: j.warna[(Math.random() * j.warna.length) | 0] };
  }
  function isiLalu() {
    s.lalu = [];
    const jenis = ['mobil', 'angkot', 'truk', 'motor', 'mobil'];
    if (panggung) jenis.push('motor', 'mobil', 'angkot', 'mobil', 'motor');
    jenis.forEach((j, i) => s.lalu.push(kendaraan(i % 3, -60 - i * (panggung ? 130 : 95), j)));
  }
  isiLalu();

  const KUNCI = 'rekorPejabat', TUJUAN = 3000; // meter sampai Balai Warga
  try { s.rekor = +localStorage.getItem(KUNCI) || 0; } catch {}
  let setirT = -999, salahT = 0, peringatan = 0, sabarT = 0;
  function tambahProtes(n) { if (s.screen !== 'PLAYING') return; s.protes = Math.min(100, s.protes + n); salahT = s.tick; }
  // nilai rapor: menyalip dengan santun menambah, menyenggol dan kebanyakan sirine mengurangi
  const hitungNilai = () => Math.max(0, Math.min(100, Math.round(40 + s.santun * 2 + Math.min(10, s.sapa * 2 + s.hindar) - s.senggolan * 7 - s.sirineDetik * 1.3 - s.kena * 5)));
  let naskah = [];
  function urusNaskah() {
    if (s.screen !== 'GAMEOVER' && s.screen !== 'SAMPAI') return;
    s.akhirT++;
    while (naskah.length && s.akhirT >= naskah[0][0] * 60) { const [, siapa, teks, dx, dz] = naskah.shift(); bunyi.nada(siapa === 'pejabat' ? 196 : 294, 0.08, 0, 0.04, 'triangle'); s.celoteh = [...s.celoteh.slice(siapa === 'pejabat' ? 9 : -1), { k: { x: s.x + dx, y: 218 - dz, jenis: 'orang' }, teks, siapa, t: 1e9 }]; }
  }
  function selesai(layar) {
    s.nilai = hitungNilai(); if (layar === 'GAMEOVER') s.nilai = Math.min(s.nilai, 40);
    if (s.nilai > s.rekor) { s.rekor = s.nilai; try { localStorage.setItem(KUNCI, String(s.nilai)); } catch {} }
    s.screen = layar; s.isi = []; s.teksT = 0; s.dada = 0; s.asasin = null;
    // percakapan warga dan pejabat; [detik ke-, siapa, teks, geser x, geser depan]
    const tot = s.sirineDetik * 1.3 >= s.senggolan * 7;
    s.celoteh = []; s.akhirT = 0;
    naskah = layar === 'SAMPAI'
      ? [[1.2, 'warga', 'Selamat datang, Pak!', -40, 78], [4.2, 'warga', s.sirineDetik < 4 ? 'Ga pakai tot tot, salut!' : 'Akhirnya sampai juga, Pak!', 42, 70], [7, 'pejabat', 'Terima kasih. Ini jalan kita bersama.', 0, 58]]
      : [[0.5, 'warga', 'Berhenti! Turun dulu, Pak!', -40, 78], [2.8, 'warga', tot ? 'Kami juga ngejar waktu, Pak!' : 'Kendaraan kami disenggol semua!', 42, 70], [6.4, 'warga', 'Ini jalan rakyat, bukan jalan pribadi!', -36, 84], [8.8, 'pejabat', tot ? 'Maaf, Bapak Ibu. Sirinenya saya matikan.' : 'Maaf, Bapak Ibu. Saya ganti kerusakannya.', 0, 58]];
    (layar === 'SAMPAI' ? [523, 659, 784, 1047] : [330, 262, 196]).forEach((f, i) => bunyi.nada(f, 0.2, i * 0.16, 0.07));
  }
  function urusWarga(sirineAktif) {
    if (s.screen !== 'PLAYING') return;
    if (sirineAktif) { tambahProtes(0.045); s.sirineDetik += 1 / 60; }
    else if (s.tick - salahT > 200) s.protes = Math.max(0, s.protes - 0.014); // warga pelan-pelan reda
    if (s.protes < 45) peringatan = 0;
    if (s.protes >= 80 && peringatan < 2) { peringatan = 2; pesan('Awas, warga mau demo!'); } else if (s.protes >= 55 && peringatan < 1) { peringatan = 1; pesan('Warga mulai marah!'); }
    if (panggung) for (const k of s.lalu) if (!k.lolos && k.y > 236) { // tersalip
      k.lolos = true; if (k.kotor || k.diusir || k.memberi || s.tick - setirT > 300) continue; // yang dihitung cuma salip hasil nyetir sendiri
      s.santun++; s.protes = Math.max(0, s.protes - 1);
      if (s.santun % 6 === 0) s.celoteh = [...s.celoteh.slice(-1), { k, teks: SANTUN[(s.santun / 6 - 1) % SANTUN.length], t: 130, baik: true }];
    }
    if (s.protes >= 100) selesai('GAMEOVER'); else if (s.jarak >= TUJUAN) selesai('SAMPAI');
  }
  function pesan(t) { if (s.asasin && !s.asasin.sudah && s.dada > 0 && s.asasin.t > 0) return; s.teks = t; s.teksT = 80; } // peringatan "nunduk" jangan sampai tertimpa pesan lain

  // Lalu lintas versi 3D. Belum ada tabrakan, jadi kendaraan memberi ruang ke iring-iringan.
  // Tiap kendaraan memilih sisi SEKALI lalu bertahan di situ sampai terlewati; kalau dipilih ulang tiap frame, mobilnya bergetar.
  const LEBAR = { mobil: 33, angkot: 31, truk: 37, motor: 13 }, PANJANG = { mobil: 49, angkot: 44, truk: 70, motor: 23 }; // ukuran model 3D, termasuk spion
  const rapat = (k, l) => Math.abs(k.y - l.y) < (PANJANG[k.jenis] + PANJANG[l.jenis]) / 2 + 14;
  const tepi = (k, sisi) => { // posisi aman di kiri (-1) atau kanan (1) iring-iringan
    const jarak = LEBAR[k.jenis] / 2 + 36, x = s.x + sisi * jarak;
    return sisi < 0 ? Math.max(20, x) : Math.min(220, x);
  };
  const muat = (k, sisi) => Math.abs(tepi(k, sisi) - s.x) >= LEBAR[k.jenis] / 2 + 32;
  const kosong = (k, x) => !s.lalu.some((l) => l !== k && rapat(k, l) && Math.abs(l.x - x) < (LEBAR[k.jenis] + LEBAR[l.jenis]) / 2 + 3);
  // Badan iring-iringan. a..b = jarak ke depan (minus = ke belakang), w = setengah lebar, x = posisi sekarang.
  // Mobil pengawal dan motor patwal menyusul K 1 dengan jeda, jadi posisinya dihitung sendiri-sendiri.
  const K1 = { a: -27, b: 27, w: 18, x: 120 }, KAWAL = { a: -90, b: -37, w: 17, x: 120, geser: 0, lekas: 0.09 }, P0 = { a: 47, b: 74, w: 8, x: 94, geser: -26, lekas: 0.12 }, P1 = { a: 61, b: 88, w: 8, x: 146, geser: 26, lekas: 0.1 };
  const BARIS = { a: 47, b: 88, w: 34, x: 120, baris: true }; // ruang di antara dua motor patwal, supaya tidak ada yang terselip di situ
  const BADAN = [K1, KAWAL, P0, P1], HADANG = [...BADAN, BARIS]; s.badan = { kawal: KAWAL, patwal: [P0, P1] };
  const sejajar = (k, b, longgar = 0) => { const dy = 218 - k.y, h = PANJANG[k.jenis] / 2 + longgar; return dy + h > b.a && dy - h < b.b; };
  // apakah kendaraan ini harus lolos ke depan badan b (bukan mengantre di belakangnya)
  const diDepan = (k, b) => { const dy = 218 - k.y; return b === K1 || b.baris ? dy > 0 : dy > (b.a + b.b) / 2 || (b !== KAWAL && dy > 0 && Math.abs(k.x - K1.x) < jarakX(k, K1)); };
  const jarakX = (k, b) => LEBAR[k.jenis] / 2 + b.w; // jarak samping terdekat tanpa bersentuhan
  // geser satu badan ke x baru, berhenti kalau tersentuh kendaraan warga; mengembalikan kendaraan yang disentuh
  function geserBadan(b, xBaru) {
    let kena = null; const lama = b.x;
    for (const k of s.lalu) {
      if (!sejajar(k, b, 2)) continue; const m = jarakX(k, b) + 1, d0 = k.x - lama, d1 = k.x - xBaru;
      if (Math.abs(d1) < m && (Math.abs(d1) < Math.abs(d0) || d0 * d1 < 0)) { xBaru = Math.abs(d0) >= m ? k.x - Math.sign(d0) * m : lama; kena = k; }
    }
    b.x = xBaru; return kena;
  }
  // warga protes kalau kesenggol
  const PROTES = {
    mobil: ['Woi! Ini jalan rakyat!', 'Jangan seenaknya sendiri, dong!', 'Jalan ini dari pajak kami, Pak!', 'Buru-buru amat, Pak?', 'Baret nih! Siapa yang ganti?'],
    motor: ['Woii, nyenggol!', 'Ini jalan umum, woi!', 'Hampir jatuh, Pak!', 'Kami juga mau pulang!'],
    angkot: ['Woi, penumpang saya kaget!', 'Jalan rakyat ini, Pak!', 'Sabar, lagi cari sewa!'],
    truk: ['Woi, muatan saya tumpah!', 'Gede begini masih disenggol!', 'Jangan seenaknya, Bos!'],
  };
  const SANTUN = ['Makasih Pak, tertib!', 'Nah, gitu dong, Pak!', 'Adem lihatnya, Pak.', 'Pejabat teladan nih!', 'Hati-hati di jalan, Pak!'];
  let protesLalu = '', protesT = 0;
  function senggol(k, arah) {
    if (s.tick < (k.kebal || 0)) return;
    k.kebal = s.tick + 100; k.kotor = true; s.senggolan++; tambahProtes(k.jenis === 'motor' ? 24 : 18); k.vx = (k.vx || 0) + arah * 2.2; k.oleng = arah; s.benturan = 1;
    bunyi.nada(95, 0.12, 0, 0.12, 'triangle');
    if (s.tick - protesT < 45) return;
    protesT = s.tick; const f = { mobil: 370, motor: 620, angkot: 330, truk: 185 }[k.jenis]; bunyi.nada(f, 0.1, 0.16, 0.05); bunyi.nada(f, 0.24, 0.3, 0.05);
    const p = PROTES[k.jenis].filter((x) => x !== protesLalu); protesLalu = protesLalu ? p[(Math.random() * p.length) | 0] : 'Woii, ini jalan rakyat! Jangan seenaknya sendiri!';
    s.celoteh = [...s.celoteh.filter((c) => c.k !== k).slice(-1), { k, teks: protesLalu, t: 170 }];
  }
  function gerakIring() {
    const usai = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', kena = geserBadan(K1, s.x); s.x = K1.x;
    if (kena && s.screen === 'PLAYING') senggol(kena, Math.sign(kena.x - K1.x) || 1);
    for (const b of [KAWAL, P0, P1]) { b.xl = b.x; geserBadan(b, b.x + (s.x + (usai && b !== KAWAL ? Math.sign(b.geser) * 92 : b.geser) - b.x) * (usai ? 0.05 : b.lekas)); }
    if (P1.x - P0.x < 20) geserBadan(P0, P1.x - 20);
    BARIS.x = (P0.x + P1.x) / 2; BARIS.w = (P1.x - P0.x) / 2 + 6;
  }
  // jaring pengaman: kalau masih ada yang bersinggungan, pisahkan sedikit demi sedikit
  function pisahkan() {
    for (let putaran = 0; putaran < 3; putaran++) {
      for (let i = 0; i < s.lalu.length; i++) for (let j = i + 1; j < s.lalu.length; j++) {
        const p = s.lalu[i], q = s.lalu[j], dx = q.x - p.x, dy = q.y - p.y, ox = (LEBAR[p.jenis] + LEBAR[q.jenis]) / 2 + 1 - Math.abs(dx), oy = (PANJANG[p.jenis] + PANJANG[q.jenis]) / 2 + 3 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) { const a = Math.sign(dx) || 1, n = Math.min(ox / 2, 1.4); p.x = Math.max(18, p.x - a * n); q.x = Math.min(222, Math.max(18, q.x + a * n)); if (p.x > 222) p.x = 222; }
        const depan = dy > 0 ? p : q, belakang = dy > 0 ? q : p, n = Math.min(oy, ox < oy ? 0.8 : 3); if (harusMaju(depan)) depan.y -= n; else belakang.y += n; // di depan kita: yang depan maju; di belakang: yang belakang mundur
      }
      for (const k of s.lalu) for (const b of BADAN) {
        if (!sejajar(k, b)) continue; const dx = k.x - b.x, ox = jarakX(k, b) - Math.abs(dx); if (ox <= 0) continue;
        const dy = 218 - k.y, h = PANJANG[k.jenis] / 2, maju = b.b - (dy - h), mundur = dy + h - b.a;
        if (ox < Math.min(maju, mundur)) k.x += (Math.sign(dx) || 1) * Math.min(ox, 0.9); else if (diDepan(k, b)) k.y -= Math.min(maju, 3); else k.y += Math.min(mundur, 3);
      }
    }
  }
  // Cari tempat minggir terdekat yang kosong (lajur sebelah atau bahu jalan). null = belum ada celah.
  // di depan iring-iringan, atau tepat di depan mobil patroli yang belum sempat pindah lajur: harus terus maju
  const harusMaju = (k) => { const dy = 218 - k.y; return dy >= 70 || (dy > -63 && Math.abs(k.x - KAWAL.x) < jarakX(k, KAWAL) + 2); };
  const diJalur = (k) => HADANG.some((b) => b !== KAWAL && Math.abs(k.x - b.x) < jarakX(k, b) + 3);
  function cariCelah(k) {
    const samping = sejajar(k, K1, 6) || sejajar(k, KAWAL, 6); // sudah sejajar: jangan menyeberang ke sisi lain
    const aman = (x) => (!samping || (x - s.x) * (k.x - s.x) > 0) && HADANG.every((b) => b === KAWAL || Math.abs(x - b.x) >= jarakX(k, b) + 3) && kosong(k, x);
    if (!diJalur(k)) { const bahu = k.x < s.x ? 26 : 214; return aman(bahu) ? bahu : k.x; } // di samping: merapat ke bahu, memberi ruang
    if (k.tuju != null && Math.abs(k.tuju - k.x) > 3 && aman(k.tuju)) return k.tuju; // tetap pada pilihan semula, jangan bimbang
    let pilihan = null; for (const x of [26, 64, 120, 176, 214]) if (aman(x) && (pilihan === null || Math.abs(x - k.x) < Math.abs(pilihan - k.x))) pilihan = x;
    return pilihan;
  }
  const laju = (k) => k.v * (k.jenis === 'motor' ? 1.9 : 1.5);
  function atur(k, kec, didengar) {
    const dy = 218 - k.y, berhenti = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', maju = berhenti ? kec : kec - laju(k);
    // warga jalan di lajurnya sendiri; baru minggir kalau dengar sirine atau klakson, atau habis kesenggol
    if (didengar && dy > -60 && dy < 700) { k.minggir = s.tick + 260; if (dy < 420) k.diusir = true; }
    const nurut = s.tick < (k.minggir || 0) && dy > -130, kaget = s.tick < (k.kebal || 0) + 60;
    if (nurut) {
      const jauhDari = k.tuju == null ? 0 : Math.abs(k.tuju - k.x);
      if (k.tuju == null || (s.tick % 15 === 0 && jauhDari > 3) || (diJalur(k) && jauhDari <= 3)) {
        k.tuju = cariCelah(k);
        if (k.tuju != null) k.lajur = Math.max(0, Math.min(2, Math.round((k.tuju - pusat(0)) / LAJUR))); // menetap di situ, tidak balik ke depan kita
      }
      k.tx = k.tuju ?? k.x;
    } else if (kaget) { const a = k.x < s.x ? -1 : 1; k.tx = a < 0 ? Math.min(tepi(k, -1), pusat(k.lajur)) : Math.max(tepi(k, 1), pusat(k.lajur)); }
    else { k.tuju = null; k.tx = pusat(k.lajur); }
    let g = maju; const h = PANJANG[k.jenis] / 2;
    // disuruh minggir: ngebut sebentar sampai lepas dari motor patwal, baru pindah
    if (nurut && !berhenti && dy - h > 20 && diJalur(k)) { const sela = dy - h - BARIS.b; g = Math.min(g, sela < 14 ? -2.2 : k.tuju == null || k.buntu ? -1.9 : sela < 40 ? -0.7 : 0.4); }
    if (!harusMaju(k)) { // di samping atau di belakang iring-iringan: mengerem kalau yang di depannya lebih pelan
      for (const m of s.lalu) if (m !== k && m.y < k.y && k.y - m.y < 170 && Math.abs(m.x - k.x) < (LEBAR[k.jenis] + LEBAR[m.jenis]) / 2 + 2) { const sela = k.y - m.y - (PANJANG[k.jenis] + PANJANG[m.jenis]) / 2; if (sela < 40) g = Math.max(g, (m.g ?? maju) + (sela < 14 ? 0.9 : 0)); }
    } else for (const l of s.lalu) if (l !== k && l.y > k.y && l.y - k.y < 170 && Math.abs(l.x - k.x) < (LEBAR[k.jenis] + LEBAR[l.jenis]) / 2 + 2) {
      const sela = l.y - k.y - (PANJANG[k.jenis] + PANJANG[l.jenis]) / 2; if (sela < 45) g = Math.min(g, (l.g ?? maju) - (sela < 14 ? 0.8 : 0)); // l lebih dekat ke kita: k ikut lajunya
    }
    if (berhenti && dy > -80 && dy < 250) g = -2.6; // jalan di sekitar iring-iringan dikosongkan untuk warga
    for (const b of HADANG) { // di jalur yang sama dengan salah satu badan iring-iringan
      if (Math.abs(k.x - b.x) >= jarakX(k, b) + 2 || (b.baris && dy - h < 20)) continue;
      if (diDepan(k, b)) { const sela = dy - h - b.b; if (sela < 14) g = Math.min(g, sela < 5 ? -0.8 : 0); } // di depan: jangan mundur ke arah kita
      else { const sela = b.a - (dy + h); if (sela < 40) g = Math.max(g, sela < 8 ? 0.8 : 0); } // di belakang: ikut antre
    }
    k.g = (k.g ?? g) + (g - (k.g ?? g)) * 0.18; k.y += k.g;
    // geser halus dengan batas kecepatan, dan tidak menyenggol kendaraan di sebelah
    let mau = Math.max(-2.7, Math.min(2.7, (k.tx - k.x) * (nurut ? 0.1 : 0.07)));
    for (const l of s.lalu) if (l !== k && rapat(k, l)) { const d = l.x - k.x, min = (LEBAR[k.jenis] + LEBAR[l.jenis]) / 2 + 3; if (Math.abs(d) < min + 5 && d * mau > 0) mau = 0; }
    for (const b of BADAN) if (sejajar(k, b, 10) && Math.abs(k.x - b.x) < jarakX(k, b) + 4 && (b.x - k.x) * mau > 0) mau = 0; // jangan bergeser masuk ke iring-iringan
    k.buntu = nurut && mau === 0 && Math.abs(k.tx - k.x) > 4; // jalan ke sampingnya tertutup
    if (mau === 0 && k.vx) k.vx *= 0.5;
    k.vx = (k.vx || 0) + (mau - (k.vx || 0)) * 0.2; k.x += k.vx;
  }

  // petir energi di jalan: langsung nambah, lalu energi pulih 5x lebih cepat selama 6 detik
  let petirLagi = 260;
  function urusPetir(kec) {
    if (s.screen === 'PLAYING' && (petirLagi -= kec) <= 0) { petirLagi = 1100 + Math.random() * 900; s.isi.push({ x: pusat((Math.random() * 3) | 0), y: panggung ? -900 : -30 }); }
    for (const p of s.isi) {
      p.y += kec;
      if (Math.abs(p.x - s.x) < 27 && Math.abs(p.y - 218) < 36) { p.diambil = true; s.energi = Math.min(100, s.energi + 20); s.pacu = 360; pesan('Energi tot tot!'); [660, 880, 1320].forEach((f, i) => bunyi.nada(f, 0.09, i * 0.07, 0.06)); }
    }
    s.isi = s.isi.filter((p) => !p.diambil && p.y < H + 130);
  }

  // ===== Dada dada =====
  // Pejabat muncul dari atap mobil dan menyapa warga: protesnya turun. Tapi jangan keseringan. Tiap dada menaikkan `rawan`
  // (turun lagi pelan-pelan), dan makin rawan makin besar peluang ada asasin di trotoar yang melempar atau menembak pakai pistol air.
  // Selagi berdiri di atap, menekan tombol dada sekali lagi berarti nunduk.
  const LAMA_DADA = 190, NAIK_RAWAN = 45, TURUN_RAWAN = NAIK_RAWAN / (22 * 60), AMAN = 25; // sekitar 22 detik sampai aman lagi
  const BIDIK = 60, SENJATA = { telur: { terbang: 34, lengkung: 1.7, kena: 'Kena telur!' }, tomat: { terbang: 34, lengkung: 1.7, kena: 'Kena tomat!' }, sandal: { terbang: 32, lengkung: 1.3, kena: 'Kena sandal!' }, air: { terbang: 20, lengkung: 0.15, kena: 'Basah kuyup!' } };
  const BALAS = ['Dadaaah, Pak!', 'Eh, disapa Bapak!', 'Sehat terus, Pak!', 'Halo, Pak!'], BOSAN = ['Dada mulu, Pak!', 'Kerja, Pak, jangan dada terus!', 'Lah, dada lagi?'], KAGET = { telur: 'Aduh, jas saya!', tomat: 'Aduh, jas saya!', sandal: 'Sandal siapa ini?', air: 'Waduh, basah semua!' };
  const atap = { x: 120, y: 218, jenis: 'atap' }; // tempat balon ucapan pejabat di atap mobil
  let asasinT = 0, sudahDada = 0, segar = true;
  function mulaiDada() {
    segar = s.rawan < AMAN; const peluang = sudahDada === 0 ? 0 : segar ? 0.08 : s.rawan < 60 ? 0.6 : 0.95;
    sudahDada++; s.dada = LAMA_DADA; s.noda = ''; s.rawan = Math.min(100, s.rawan + NAIK_RAWAN);
    asasinT = !s.asasin && Math.random() < peluang ? 12 + ((Math.random() * 20) | 0) : 0;
    pesan(input.sirine ? 'Dada kok sambil tot tot?' : 'Dada dada!'); [523, 659, 784].forEach((f, i) => bunyi.nada(f, 0.1, i * 0.08, 0.05, 'triangle'));
  }
  function nunduk() { s.dada = 0; bunyi.nada(330, 0.08, 0, 0.05, 'triangle'); bunyi.nada(220, 0.1, 0.07, 0.05, 'triangle'); }
  function sambut() { // yang membalas: kendaraan terdekat di depan
    const k = s.lalu.filter((l) => l.y > -140 && l.y < 205 && !s.celoteh.some((c) => c.k === l)).sort((a, b) => b.y - a.y)[0]; if (!k) return;
    const daftar = segar ? BALAS : BOSAN; s.celoteh = [...s.celoteh.slice(-1), { k, teks: daftar[(Math.random() * daftar.length) | 0], t: 110, baik: segar }];
  }
  function datangkanAsasin() {
    const nama = Object.keys(SENJATA), jenis = nama[(Math.random() * nama.length) | 0], w = SENJATA[jenis], sisi = Math.random() < 0.5 ? -1 : 1;
    // jaraknya diatur supaya saat lemparannya sampai, dia masih sekitar 15 meter di depan mobil
    const a = s.asasin = { jenis, jenisBalon: 'asasin', sisi, x: panggung ? 120 + sisi * 134 : sisi < 0 ? 14 : 226, y: 218 - 150 - s.kec * (BIDIK + w.terbang), fase: 'incar', t: 0, p: 0, terbang: w.terbang, lengkung: w.lengkung };
    s.celoteh = [{ k: a, teks: 'Awas!', siapa: 'awas', t: BIDIK }];
    pesan('Ada yang ngincer, nunduk!'); s.teksT = BIDIK + w.terbang; for (const o of [0, 0.14]) bunyi.nada(988, 0.07, o, 0.07);
  }
  function kenaLempar(a) {
    s.kena++; s.noda = a.jenis; s.dada = 64; s.larang = 480; s.energi = Math.max(0, s.energi - 25); s.kec *= 0.5; s.benturan = 1;
    pesan(SENJATA[a.jenis].kena); bunyi.nada(150, 0.12, 0, 0.13, 'triangle'); bunyi.nada(88, 0.22, 0.06, 0.12, 'triangle');
    s.celoteh = [...s.celoteh.filter((c) => c.k !== a).slice(-1), { k: atap, teks: KAGET[a.jenis], siapa: 'pejabat', t: 120 }];
  }
  function urusAsasin(kec) {
    const a = s.asasin; if (!a) return;
    a.xl = a.x; a.yl = a.y; a.t++; a.y += kec;
    if (a.fase === 'incar' && a.t >= BIDIK) {
      a.fase = 'lempar'; a.t = 0; a.dari = { x: a.x - a.sisi * 6, y: a.y }; bunyi.nada(a.jenis === 'air' ? 1400 : 520, 0.12, 0, 0.05, 'sawtooth');
      s.celoteh = [...s.celoteh.filter((c) => c.k !== a).slice(-1), { k: a, teks: a.jenis === 'air' ? 'Mandi dulu, Pak!' : 'Rasain nih, Pak!', siapa: 'asasin', t: 100 }];
    }
    if (a.dari) { // yang dilempar atau disemprotkan. p: 0 = lepas dari tangan, 1 = sampai di pejabat, lebih dari 1 = lewat
      a.p += 1 / a.terbang;
      if (a.p >= 1 && !a.sudah) {
        a.sudah = true; a.fase = 'kabur';
        if (s.dada > 0) { kenaLempar(a); a.dari = null; } else { s.hindar++; pesan('Fiuh, meleset!'); [660, 880].forEach((f, i) => bunyi.nada(f, 0.09, i * 0.08, 0.05, 'triangle')); }
      }
      if (a.p > 1.9) a.dari = null;
    }
    if (a.fase === 'kabur') a.x += a.sisi * 1.5;
    if (a.y > 330 || (a.fase === 'kabur' && !a.dari && Math.abs(a.x - 120) > 330)) s.asasin = null;
  }
  function urusDada(kec) {
    urusAsasin(kec); atap.x = s.x; if (s.larang > 0) s.larang--; if (s.screen !== 'PLAYING') return;
    if (s.dada <= 0) { s.rawan = Math.max(0, s.rawan - TURUN_RAWAN); return; }
    s.dada--; const t = LAMA_DADA - s.dada, tenangkan = !s.noda && !(input.sirine && s.energi > 0); // dada sambil tot tot atau belepotan ga ada gunanya
    if (tenangkan) s.protes = Math.max(0, s.protes - (segar ? 0.067 : 0.02));
    if (tenangkan && t === 45 && !s.asasin) sambut(); if (tenangkan && segar && t === 75) s.sapa++;
    if (asasinT && t >= asasinT && !s.noda) { asasinT = 0; datangkanAsasin(); }
  }

  // muncul lagi di ujung jalan, di lajur yang kosong
  function munculLagi(k) {
    const paling = Math.min(-JAUH, ...s.lalu.map((l) => l.y - 110)); k.y = paling - Math.random() * 60; k.lajur = (Math.random() * 3) | 0;
    k.x = k.tx = pusat(k.lajur); k.v = 0.9 + Math.random() * 0.5; k.tuju = null; k.vx = 0; k.g = undefined; k.lolos = k.kotor = k.diusir = k.memberi = false; k.minggir = k.kebal = k.antre = 0; k.yl = undefined;
  }

  function langkah() {
    s.gl = s.gulir; s.xl = s.x; for (const k of s.lalu) { k.xl = k.x; k.yl = k.y; } for (const p of s.isi) p.yl = p.y; // posisi lama, untuk menghaluskan gambar
    s.tick++; if (s.teksT > 0) s.teksT--; if (s.klakson > 0) s.klakson--;
    const ngebut = input.sirine && s.energi > 0 && s.screen === 'PLAYING';
    s.kec += ((s.screen === 'GAMEOVER' || s.screen === 'SAMPAI' ? 0 : s.screen !== 'PLAYING' ? (panggung ? 2.4 : 1.4) : (panggung && ngebut ? 4.3 : 3.2) + (panggung ? Math.min(0.6, s.jarak / 5000) : 0)) - s.kec) * 0.04;
    if (panggung && s.screen === 'PLAYING') { // ada kendaraan di depan: ikut antre, jangan menabrak
      let batas = 9, penahan = null;
      for (const k of s.lalu) for (const b of HADANG) { const sela = 218 - k.y - PANJANG[k.jenis] / 2 - b.b; if (sela > (b.baris ? -50 : -14) && sela < 200 && Math.abs(k.x - b.x) < jarakX(k, b) + 2) { const v = laju(k) + Math.max(-0.4, (sela - 14) / 36); if (v < batas) { batas = v; penahan = k; } } }
      if (batas < s.kec) s.kec += (batas - s.kec) * 0.15;
      // sabar antre tanpa sirine: setelah sekitar 3 detik, yang di depan memberi jalan
      if (penahan && batas < 2.6 && !input.sirine && (penahan.antre = (penahan.antre || 0) + 1) > 180) { penahan.antre = 0; penahan.minggir = s.tick + 260; penahan.memberi = true; if (s.teksT === 0) pesan('Dikasih jalan, makasih!'); }
      sabarT = batas < 2.4 ? sabarT + 1 : Math.max(0, sabarT - 2); if (sabarT > 150 && s.teksT === 0) { sabarT = -700; pesan('Sabar, cari celah dulu'); }
    }
    const kec = s.kec;
    s.gulir += kec; s.jarak += kec / 8;
    s.x = Math.max(pusat(0) - 6, Math.min(pusat(2) + 6, s.x + (input.right - input.left) * 2.6));
    if (input.left !== input.right) setirT = s.tick;
    if (panggung) gerakIring();
    urusDada(kec); urusPetir(kec); if (panggung && s.screen === 'PLAYING') urusHujan(); if (s.pacu > 0) s.pacu--;
    for (const c of s.celoteh) c.t--; s.celoteh = s.celoteh.filter((c) => c.t > 0 && c.k.y < 420);
    // sirine: pakai energi, bunyi tot tot
    if (input.sirine && s.energi > 0 && s.screen === 'PLAYING') {
      s.energi = Math.max(0, s.energi - (s.pacu ? 0.15 : 0.35));
      sirineBunyi = sirine.nyala();
      if (!sirineBunyi && s.tick % 20 === 0) bunyi.nada(s.tick % 40 === 0 ? 760 : 1000, 0.17, 0, 0.05, 'sawtooth');
      if (s.teksT === 0) pesan('Minggir, ada K 1!');
    } else { s.energi = Math.min(100, s.energi + (s.pacu ? 0.6 : 0.12)); if (sirineBunyi) { sirine.mati(); sirineBunyi = false; } }
    if (s.energi <= 0) input.sirine = false;
    if (s.screen === 'PLAYING') { if (!latar.sedang()) latar.nyala(); const tv = sirineBunyi ? 0.05 : 0.16; if (tv !== vLatar) { vLatar = tv; latar.atur(tv); } }
    urusNaskah(); urusWarga(input.sirine && s.energi > 0);
    const sirineAktif = input.sirine && s.energi > 0 && s.screen === 'PLAYING';
    if (panggung) for (const k of s.lalu) {
      atur(k, kec, sirineAktif || (s.klakson > 0 && k.y > -80));
      if (k.y > LEWAT) munculLagi(k);
    }
    if (panggung) pisahkan(); else for (const k of s.lalu) {
      k.y += kec - k.v * 0.6 * (k.jenis === 'motor' ? 1.4 : 1);
      // menepi kalau di depan kita dan sirine/klakson aktif
      const didepan = k.y < 215 && k.y > 40, sejalur = Math.abs(k.x - s.x) < 34;
      if (didepan && sejalur && (sirineAktif || s.klakson > 0)) k.tx = k.x < s.x || (k.x === s.x && s.x < pusat(1)) ? JALAN0 - 6 : JALAN1 + 6;
      else if (!didepan || !sejalur) k.tx = k.tx < JALAN0 || k.tx > JALAN1 ? k.tx : pusat(k.lajur);
      if (k.y > 215 + 40) k.tx = pusat(k.lajur);
      k.x += (k.tx - k.x) * 0.08;
      if (k.y > LEWAT) { k.y = -JAUH - Math.random() * 120; k.lajur = (Math.random() * 3) | 0; k.x = k.tx = pusat(k.lajur); k.v = 0.9 + Math.random() * 0.5; }
    }
  }

  const kotakR = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), w, h); };
  function mobilKecil(x, y, w, h, warna) {
    kotakR(x, y, w, h, warna); kotakR(x, y - h * 0.12, w - 6, h * 0.34, 'rgba(255,255,255,.55)'); kotakR(x, y + h * 0.3, w - 8, 4, 'rgba(0,0,0,.25)');
    kotakR(x - w / 2 + 3, y + h / 2 - 2, 4, 3, '#ff6b6b'); kotakR(x + w / 2 - 3, y + h / 2 - 2, 4, 3, '#ff6b6b');
  }
  function lukisKendaraan(k) {
    if (k.jenis === 'truk') { kotakR(k.x, k.y, k.w, k.h, k.warna); kotakR(k.x, k.y - 24, k.w - 4, 18, '#b9c1d1'); kotakR(k.x, k.y + 6, k.w - 6, 40, '#a1abc0'); kotakR(k.x - 10, k.y + 34, 4, 3, '#ff6b6b'); kotakR(k.x + 10, k.y + 34, 4, 3, '#ff6b6b'); }
    else if (k.jenis === 'angkot') { mobilKecil(k.x, k.y, k.w, k.h, k.warna); kotakR(k.x, k.y + 2, k.w, 3, '#3a7d44'); }
    else if (k.jenis === 'motor') { kotakR(k.x, k.y, 6, k.h, k.warna); kotakR(k.x, k.y - 4, 10, 4, '#e8e8f0'); kotakR(k.x, k.y + 2, 6, 6, '#e07b39'); }
    else mobilKecil(k.x, k.y, k.w, k.h, k.warna);
  }
  function patwal(x, y) {
    kotakR(x, y, 8, 22, '#f2f4fa'); kotakR(x, y - 6, 12, 4, '#2b3350'); kotakR(x, y + 4, 6, 6, '#3274ae');
    const m = Math.floor(s.tick / 8) % 2 === 0, aktif = input.sirine && s.energi > 0 && s.screen === 'PLAYING';
    kotakR(x, y - 11, 6, 3, aktif ? (m ? '#ff4d5e' : '#4d8dff') : '#8590ad');
  }
  function mobilPolisi(x, y) {
    kotakR(x, y, 24, 40, '#f4f6fb'); kotakR(x, y - 6, 24, 14, '#2f4a9a'); kotakR(x, y - 6, 18, 8, 'rgba(255,255,255,.5)'); kotakR(x, y + 14, 24, 8, '#2f4a9a');
    const m = Math.floor(s.tick / 8) % 2 === 0, aktif = input.sirine && s.energi > 0 && s.screen === 'PLAYING';
    kotakR(x - 5, y - 1, 8, 4, aktif ? (m ? '#ff4d5e' : '#5a3a44') : '#8590ad'); kotakR(x + 5, y - 1, 8, 4, aktif ? (m ? '#3a4466' : '#4d8dff') : '#8590ad');
    kotakR(x - 8, y + 19, 4, 2, '#ff6b6b'); kotakR(x + 8, y + 19, 4, 2, '#ff6b6b');
  }
  function mobilVip(x, y) {
    // bodi hitam, plat K 1 di belakang
    kotakR(x, y, 28, 48, '#10162e'); kotakR(x, y - 6, 22, 14, '#2a3558'); kotakR(x, y - 6, 18, 9, 'rgba(160,190,255,.35)');
    kotakR(x, y + 9, 22, 5, '#2a3558'); kotakR(x - 10, y + 22, 5, 3, '#ff6b6b'); kotakR(x + 10, y + 22, 5, 3, '#ff6b6b');
    kotakR(x - 14, y - 4, 2, 6, '#2a3558'); kotakR(x + 14, y - 4, 2, 6, '#2a3558');
    kotakR(x, y + 19, 17, 8, '#f6f1d9');
    ctx.fillStyle = '#10162e'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('K 1', x, y + 19.5);
    kotakR(x - 13, y - 22, 3, 2, '#ffe9a6'); kotakR(x + 13, y - 22, 3, 2, '#ffe9a6');
  }

  const WARNA_NODA = { telur: '#ffe28a', tomat: '#e0302f', sandal: '#3da5ff', air: '#8fd6ff' };
  function lukis() {
    ctx.fillStyle = '#47a05b'; ctx.fillRect(0, 0, W, H);
    for (let i = -1; i < 9; i++) { const y = ((i * 40 + s.gulir * 0.6) % 360) - 40; ctx.fillStyle = '#42985a'; ctx.fillRect(0, y, JALAN0 - 8, 20); ctx.fillRect(JALAN1 + 8, y, W - JALAN1 - 8, 20); }
    ctx.fillStyle = '#8d97ab'; ctx.fillRect(JALAN0 - 8, 0, JALAN1 - JALAN0 + 16, H);
    ctx.fillStyle = '#4a526a'; ctx.fillRect(JALAN0, 0, JALAN1 - JALAN0, H);
    ctx.fillStyle = '#f2f4fa'; ctx.fillRect(JALAN0 - 2, 0, 2, H); ctx.fillRect(JALAN1, 0, 2, H);
    for (let l = 1; l < 3; l++) for (let y = -40 + (s.gulir % 40); y < H; y += 40) { ctx.fillStyle = '#e9ecf6'; ctx.fillRect(JALAN0 + LAJUR * l - 1, y, 2, 20); }
    for (const k of s.lalu.slice().sort((a, b) => a.y - b.y)) lukisKendaraan(k);
    for (const p of s.isi) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); [[3, -11], [-7, 2], [-1, 2], [-3, 11], [7, -2], [1, -2]].forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](p.x + a, p.y + b)); ctx.fill(); }
    // iring-iringan: patwal di depan, VIP, pengawal di belakang
    const yv = 218, goyang = Math.sin(s.tick * 0.05) * 0.5;
    patwal(s.x - 22, yv - 56 + goyang); patwal(s.x + 22, yv - 70 + goyang);
    mobilVip(s.x, yv);
    mobilPolisi(s.x - 2, yv + 58);
    if (s.dada > 0) { const l = Math.sin(s.tick * 0.35) * 4; kotakR(s.x, yv - 4, 12, 7, '#1d2540'); kotakR(s.x, yv - 6, 7, 7, '#d8a47f'); kotakR(s.x, yv - 9, 7, 3, '#0c0e16'); kotakR(s.x + 9 + l / 2, yv - 12, 3, 9, '#1d2540'); kotakR(s.x + 9 + l, yv - 17, 4, 4, '#d8a47f'); if (s.noda) kotakR(s.x, yv - 4, 9, 5, WARNA_NODA[s.noda]); }
    if (s.asasin) { const a = s.asasin; kotakR(a.x, a.y, 11, 13, '#4a3a6b'); kotakR(a.x, a.y - 8, 8, 7, '#2b2140'); kotakR(a.x, a.y - 7, 8, 3, '#ef476f'); if (a.dari) { const q = a.p, x = a.dari.x + (s.x - a.dari.x) * q, y = a.dari.y + (yv - 6 - a.dari.y) * q; kotakR(x, y, 7, 7, WARNA_NODA[a.jenis]); } }
    // sirine menyala: cahaya samping
    if (input.sirine && s.energi > 0 && s.screen === 'PLAYING') {
      const m = Math.floor(s.tick / 8) % 2 === 0; ctx.fillStyle = m ? 'rgba(255,77,94,.16)' : 'rgba(77,141,255,.16)'; ctx.fillRect(0, HUD, W, H - HUD);
    }
    // HUD
    ctx.fillStyle = '#151b3a'; ctx.fillRect(0, 0, W, HUD);
    ctx.font = 'bold 10px monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(String(Math.floor(s.jarak)).padStart(5, '0') + ' m', 5, 8);
    ctx.fillStyle = '#2a3158'; ctx.fillRect(W - 76, 4, 70, 8); ctx.fillStyle = s.energi < 25 ? '#ef476f' : '#ffd166'; ctx.fillRect(W - 76, 4, 70 * s.energi / 100, 8);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9fb0d8'; ctx.fillText('SIRINE', W - 80, 8);
    if (s.teksT > 0) { ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.strokeStyle = '#0a0e22'; ctx.lineWidth = 3; ctx.fillStyle = '#ffd166'; ctx.strokeText(s.teks, W / 2, 56); ctx.fillText(s.teks, W / 2, 56); }
  }

  // cuaca: berangkat cerah, lalu tiba-tiba hujan di tengah perjalanan, dan reda sebelum sampai. Titiknya beda tiap main.
  const suaraHujan = buatSuaraHujan(); let hujanDari = 1e9, hujanSampai = 1e9;
  function jadwalHujan() { s.hujan = false; hujanDari = 850 + Math.random() * 550; hujanSampai = hujanDari + 700 + Math.random() * 350; }
  function urusHujan() { const h = s.jarak > hujanDari && s.jarak < hujanSampai; if (h === !!s.hujan) return; s.hujan = h; if (h) suaraHujan.nyala(); else suaraHujan.mati(); pesan(h ? 'Waduh, hujan!' : 'Hujannya reda'); }

  let hudT = 0;
  function kabarHud(t) { if (!ui.hud || t - hudT < 80) return; hudT = t; ui.hud({ jarak: Math.floor(s.jarak), energi: s.energi, laju: Math.round(s.kec * 21.6), teks: s.teksT > 0 ? s.teks : '', sirine: input.sirine && s.energi > 0, pacu: s.pacu > 0, protes: s.protes, dada: s.dada > 0 && !s.noda, incar: !!s.asasin && !s.asasin.sudah && s.dada > 0, rawan: s.rawan, larang: s.larang > 0 }); }
  let raf = 0, lalu = 0, sisaW = 0, terakhir = '';
  function kabari() { if (s.screen === terakhir) return; terakhir = s.screen; sirine.mati(); latar.mati(); if (s.screen === 'PLAYING' && s.hujan) suaraHujan.nyala(); else suaraHujan.mati(); sirineBunyi = false; input.left = input.right = input.sirine = false; ui.layar?.({ layar: s.screen, jarak: Math.floor(s.jarak), nilai: s.nilai, rekor: s.rekor, santun: s.santun, senggolan: s.senggolan, sirine: Math.round(s.sirineDetik), sapa: s.sapa, kena: s.kena }); }
  function putar(t) {
    const dt = t - (lalu || t); sisaW += Math.min(100, dt) * bantu.tempo; lalu = t;
    for (; sisaW >= 1000 / 60; sisaW -= 1000 / 60) if (s.screen !== 'PAUSED') langkah();
    if (s.screen !== 'PAUSED') s.alfa = Math.min(1, sisaW / (1000 / 60));
    if (panggung) panggung.gambar(s, input, dt); else lukis();
    kabari(); kabarHud(t); raf = requestAnimationFrame(putar);
  }
  if (ctx) lukis();
  if (ctx || panggung) raf = requestAnimationFrame(putar);
  // pindah aplikasi atau tab: jeda dan diam, supaya sirine tidak terus bunyi di belakang
  function pergi() { if ((document.hidden || this === window) && s.screen === 'PLAYING') { s.screen = 'PAUSED'; kabari(); } }
  document.addEventListener('visibilitychange', pergi); window.addEventListener('pagehide', pergi);
  return {
    state: s, input, langkah,
    mulai() { bunyi.nada(880, 0.05); sirine.muat(); latar.muat(); jadwalHujan(); if (s.screen !== 'MENU') { s.x = K1.x = KAWAL.x = pusat(1); P0.x = s.x - 26; P1.x = s.x + 26; isiLalu(); } s.energi = 100; s.jarak = 0; s.pacu = 0; s.protes = s.senggolan = s.santun = s.sirineDetik = 0; s.dada = s.rawan = s.sapa = s.kena = s.hindar = s.larang = 0; s.noda = ''; s.asasin = null; sudahDada = asasinT = 0; peringatan = sabarT = 0; setirT = -999; salahT = s.tick; s.lalu.forEach((k) => { k.lolos = k.y > 200; k.kotor = k.diusir = k.memberi = false; k.antre = k.minggir = 0; }); s.isi = []; s.celoteh = []; protesLalu = ''; petirLagi = 260; s.screen = 'PLAYING'; pesan('Gas, K 1!'); kabari(); },
    jeda() { if (s.screen === 'PLAYING') s.screen = 'PAUSED'; else if (s.screen === 'PAUSED') { s.screen = 'PLAYING'; sirine.bangun(); latar.bangun(); suaraHujan.bangun(); } kabari(); },
    menu() { s.hujan = false; s.celoteh = []; s.dada = 0; s.asasin = null; s.jarak = 0; s.screen = 'MENU'; kabari(); },
    klakson() { if (s.screen !== 'PLAYING' || s.klakson > 0) return; s.klakson = 40; tambahProtes(2.5); bunyi.nada(430, 0.11, 0, 0.07); bunyi.nada(430, 0.16, 0.15, 0.07); pesan('Tin tin!'); },
    dada() { if (s.screen !== 'PLAYING') return; if (s.dada > 0) return s.noda ? undefined : nunduk(); if (s.larang > 0) return pesan('Sebentar, bersih-bersih dulu'); mulaiDada(); },
    suara(v) { bunyi.aktif = v; sirine.aktif = v; latar.aktif = v; suaraHujan.aktif = v; if (!v) { sirine.mati(); latar.mati(); suaraHujan.mati(); } else if (s.screen === 'PLAYING' && s.hujan) suaraHujan.nyala(); },
    siapkanSuara() { sirine.muat(); },
    hancur() { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', pergi); window.removeEventListener('pagehide', pergi); bunyi.tutup(); sirine.tutup(); latar.tutup(); suaraHujan.tutup(); panggung?.hancur(); },
  };
}
