import { bantu } from './tempo.js';
import { buatSuaraHujan } from './hujan.js';
import { buatBunyi } from './bunyi.js';
import { buatSirine } from './sirine.js';
import { SUARA } from '../simulator/aset/suara/daftar.js';

// Simulator Pejabat Konoha: mobil pejabat plat K 1 dikawal patwal. Sirine bikin kendaraan menepi.
// `panggung` (opsional) = penggambar 3D dari totot3d.js; tanpa itu pakai gambar 2D.
export const TUJUAN = 5000; // meter sampai gerbang Balai Warga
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
  const s = { screen: 'MENU', tick: 0, gulir: 0, x: pusat(1), energi: 100, klakson: 0, kilat: 0, teks: '', teksT: 0, jarak: 0, kec: 1.4, pacu: 0, benturan: 0, protes: 0, senggolan: 0, santun: 0, sirineDetik: 0, nilai: 0, rekor: 0, akhirT: 0, alfa: 1, isi: [], celoteh: [], lalu: [], dada: 0, rawan: 0, sapa: 0, kena: 0, hindar: 0, larang: 0, noda: '', asasin: null, gerbang: null, tiba: 0, buka: 0, vx: 0, maaf: null, berturut: 0, amuk: false, lampuList: [], lampuMerah: null, terobos: 0, lampuTunggu: 0, terobosT: 0, lecet: 0, nodaMobil: [], lemparMobil: [], akhirHijau: false, akhirPutus: false, lintasAkhir: [], alasanAkhir: '' };
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v));

  const JENIS = {
    mobil: { w: 24, h: 40, warna: ['#3f7fd0', '#c24e5b', '#4fae83', '#d9d9e6'] },
    angkot: { w: 26, h: 46, warna: ['#e8a33d'] },
    truk: { w: 30, h: 70, warna: ['#8d97ab'] },
    motor: { w: 10, h: 20, warna: ['#2b3350'] },
  };
  const acakUrutan = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // muatan truk digilir, bukan diundi: dari tiap dua truk yang lewat, satu pasti truk sawit
  const MUATAN = ['sawit', 'koperasi', 'sawit', 'ekspedisi']; let trukKe = (Math.random() * MUATAN.length) | 0;
  const muatanBaru = (jenis) => (jenis === 'truk' ? MUATAN[trukKe++ % MUATAN.length] : undefined);
  function kendaraan(lajur, y, jenis) {
    const j = JENIS[jenis];
    const geserX = lajur % 1 !== 0 ? 0 : (Math.random() - 0.5) * (jenis === 'motor' ? 14 : 6);
    return { muatan: muatanBaru(jenis), jenis, lajur, geserX, x: pusat(lajur) + geserX, tx: pusat(lajur) + geserX, y, v: 0.82 + Math.random() * 0.62, w: j.w, h: j.h, warna: j.warna[(Math.random() * j.warna.length) | 0] };
  }
  function isiLalu() {
    s.lalu = []; trukKe = (Math.random() * MUATAN.length) | 0;
    const jenis = ['mobil', 'angkot', 'truk', 'motor', 'mobil'];
    if (panggung) jenis.push('motor', 'mobil', 'truk', 'angkot', 'mobil', 'motor');
    acakUrutan(jenis);
    const ekor = [-40 - Math.random() * 60, -40 - Math.random() * 60, -40 - Math.random() * 60];
    for (const j of jenis) {
      const l = (Math.random() * 3) | 0;
      const y = ekor[l] - (100 + Math.random() * 140);
      ekor[l] = y - (j === 'truk' ? 70 : 45);
      s.lalu.push(kendaraan(l, y, j));
    }
  }
  isiLalu();

  const KUNCI = 'rekorPejabat';
  try { s.rekor = +localStorage.getItem(KUNCI) || 0; } catch {}
  let setirT = -999, salahT = 0, peringatan = 0, sabarT = 0;
  function tambahProtes(n) { if (s.screen !== 'PLAYING') return; s.protes = Math.min(100, s.protes + n); salahT = s.tick; }
  // nilai rapor: menyalip dengan santun & patuh lampu merah menambah, menyenggol, menerobos lampu merah, dan kebanyakan sirine mengurangi
  const hitungNilai = () => Math.max(0, Math.min(100, Math.round(40 + s.santun * 1.2 + s.lampuTunggu * 4 + Math.min(10, s.sapa * 2 + s.hindar) - s.senggolan * 4 - s.terobos * 8 - s.sirineDetik * 0.8 - s.kena * 4)));
  let naskah = [];
  function urusNaskah() {
    if (s.screen !== 'GAMEOVER' && s.screen !== 'SAMPAI') return;
    s.akhirT++;
    while (naskah.length && s.akhirT >= naskah[0][0] * 60) { const [, siapa, teks, dx, dz] = naskah.shift(); bunyi.nada(siapa === 'pejabat' ? 196 : 294, 0.08, 0, 0.04, 'triangle'); s.celoteh = [...s.celoteh.slice(siapa === 'pejabat' ? 9 : -1), { k: { x: s.x + dx, y: 218 - dz, jenis: 'orang' }, teks, siapa, t: 1e9 }]; }
  }
  function selesai(layar, alasan = '') {
    s.alasanAkhir = alasan || (layar === 'SAMPAI' ? 'sampai' : 'protes');
    s.nilai = hitungNilai();
    if (s.alasanAkhir === 'penjara') s.nilai = Math.min(s.nilai, 15);
    else if (layar === 'GAMEOVER') s.nilai = Math.min(s.nilai, 40);
    if (s.nilai > s.rekor) { s.rekor = s.nilai; try { localStorage.setItem(KUNCI, String(s.nilai)); } catch {} }
    s.screen = layar; s.isi = []; s.teksT = 0; s.dada = 0; s.asasin = null; s.maaf = null;
    // percakapan warga dan pejabat; [detik ke-, siapa, teks, geser x, geser depan]
    const tot = s.sirineDetik * 0.8 >= s.senggolan * 4;
    if (s.alasanAkhir !== 'penjara') s.celoteh = [];
    s.akhirT = 0;
    naskah = layar === 'SAMPAI'
      ? [[0.7, 'warga', 'Selamat datang di Balai Warga, Pak!', -40, 78], [4, 'warga', s.sirineDetik < 6 ? 'Ga pakai tot tot, salut!' : 'Akhirnya sampai juga, Pak!', 42, 70], [8, 'pejabat', 'Terima kasih. Ini jalan kita bersama.', 0, 58]]
      : s.alasanAkhir === 'penjara'
        ? [[0.5, 'warga', 'Tangkap! Nerobos lampu merah sampai nabrak penyeberang!', -38, 78], [2.8, 'pengawal', 'Waduh, Pak... Ini sudah pelanggaran berat.', 40, 68], [5.4, 'warga', 'Masuk sel sana! Jangan mentang-mentang plat K 1!', -34, 84], [8.2, 'pejabat', 'Saya bersalah... Saya siap dipenjara.', 0, 58]]
        : [[0.5, 'warga', 'Berhenti! Turun dulu, Pak!', -40, 78], [2.8, 'warga', tot ? 'Kami juga ngejar waktu, Pak!' : 'Kendaraan kami disenggol semua!', 42, 70], [6.4, 'warga', 'Ini jalan rakyat, bukan jalan pribadi!', -36, 84], [10, 'pejabat', tot ? 'Maaf, Bapak Ibu. Sirinenya saya matikan.' : 'Maaf, Bapak Ibu. Saya ganti kerusakannya.', 0, 58]];
    (layar === 'SAMPAI' ? [523, 659, 784, 1047] : s.alasanAkhir === 'penjara' ? [294, 220, 147] : [330, 262, 196]).forEach((f, i) => bunyi.nada(f, 0.22, i * 0.16, 0.08));
  }
  function urusWarga(sirineAktif) {
    if (s.screen !== 'PLAYING' || s.tiba) return;
    if (sirineAktif) { tambahProtes(0.045); s.sirineDetik += 1 / 60; }
    else if (s.tick - salahT > 200) s.protes = Math.max(0, s.protes - 0.014); // warga pelan-pelan reda
    if (s.protes < 45) peringatan = 0;
    if (s.protes >= 80 && peringatan < 2) { peringatan = 2; pesan('Awas, warga mau demo!'); } else if (s.protes >= 55 && peringatan < 1) { peringatan = 1; pesan('Warga mulai marah!'); }
    if (panggung) for (const k of s.lalu) if (!k.lolos && k.y > 236) { // tersalip
      k.lolos = true; if (k.kotor || k.diusir || k.memberi || s.tick - setirT > 300) continue; // yang dihitung cuma salip hasil nyetir sendiri
      s.santun++; s.protes = Math.max(0, s.protes - 1);
      if (s.santun % 6 === 0) s.celoteh = [...s.celoteh.slice(-1), { k, teks: SANTUN[(s.santun / 6 - 1) % SANTUN.length], t: 130, baik: true }];
    }
    if (s.protes >= 100) selesai('GAMEOVER'); else if (s.gerbang === null && s.jarak >= TUJUAN) selesai('SAMPAI');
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
  let macet = 0; // hitungan macet di depan gerbang. Kalau kelamaan, iring-iringan boleh lewat begitu saja supaya permainannya tidak buntu
  const BARIS = { a: 47, b: 88, w: 34, x: 120, baris: true }; // ruang di antara dua motor patwal, supaya tidak ada yang terselip di situ
  const BADAN = [K1, KAWAL, P0, P1], HADANG = [...BADAN, BARIS]; s.badan = { kawal: KAWAL, patwal: [P0, P1] };
  const sejajar = (k, b, longgar = 0) => { if (macet > 200) return false; const dy = 218 - k.y, h = PANJANG[k.jenis] / 2 + longgar; return dy + h > b.a && dy - h < b.b; };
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
  const klaksonWarga = (k) => { const f = { mobil: 370, motor: 620, angkot: 330, truk: 185 }[k.jenis]; bunyi.nada(f, 0.1, 0.16, 0.05); bunyi.nada(f, 0.24, 0.3, 0.05); };
  const omel = (k, teks, t = 210, baik = false) => { s.celoteh = [...s.celoteh.filter((c) => c.k !== k).slice(-2), { k, teks, t, baik }]; };
  // b = badan iring-iringan yang menyenggol. Yang disenggol pengawal juga marah, cuma protesnya separuh.
  function senggol(k, arah, b = K1) {
    if (s.tiba || s.tick < (k.kebal || 0)) return;
    const pengawal = b !== K1; k.kebal = s.tick + 100; k.kotor = true; k.marah = s.tick + 300; s.senggolan++; k.vx = (k.vx || 0) + arah * 2.2; k.oleng = arah; s.benturan = pengawal ? 0.55 : 1;
    bunyi.nada(95, 0.12, 0, 0.12, 'triangle'); if (s.tick - protesT >= 45) klaksonWarga(k);
    if (MAAF) { s.berturut++; tertibT = 0; if (s.berturut === 2) { pesan('Sekali lagi, warga ngamuk!'); s.teksT = 130; } else if (s.berturut > 2 && !s.maaf) s.amuk = true; }
    protesT = s.tick; const p = PROTES[k.jenis].filter((x) => x !== protesLalu); protesLalu = protesLalu ? p[(Math.random() * p.length) | 0] : 'Woii, ini jalan rakyat! Jangan seenaknya sendiri!';
    if (!k.cegat) omel(k, protesLalu); mulaiCegat(k, arah);
    tambahProtes((k.jenis === 'motor' ? 24 : 18) * (pengawal ? 0.5 : 1));
  }

  // Tiga kali menyenggol tanpa sempat tertib di antaranya: warga di trotoar ikut turun tangan menggedor K 1 (urutannya WAKTU_MAAF.amuk di maaf3d.js).
  // Hitungannya kembali ke nol setelah 40 detik melaju tanpa menyenggol, atau setelah pejabatnya minta maaf ke semuanya.
  let tertibT = 0; const TERTIB = 40 * 60;
  function urusTertib() { if (!s.berturut || s.maaf || s.amuk || dicegat() || s.kec < 0.5) return; if (++tertibT > TERTIB) s.berturut = tertibT = 0; }

  // ===== Dicegat =====
  // Yang kesenggol tidak terima: menyusul lewat samping, berhenti melintang di depan iring-iringan, lalu ngomel.
  // Dengan panggung.maaf (versi 3D), semua yang kesenggol pasti mencegat, antre kalau lebih dari satu, dan baru pergi setelah pejabatnya turun
  // dari K 1 dan minta maaf. Tanpa itu (V2 anime), aturan lama yang dipakai: truk cuma ngomel, yang lain kadang mencegat, dan dada bikin cepat reda.
  const CEGAT = {
    henti: ['Berhenti dulu, Pak! Lihat nih, baret!', 'Eits, mau ke mana? Minta maaf dulu!', 'Turun, Pak! Enak aja main senggol!', 'Pejabat kok nyetirnya begini?'],
    pergi: ['Lain kali hati-hati, Pak!', 'Ya udah, sana. Yang bener nyetirnya!', 'Awas kalau nyenggol lagi!'],
    luluh: ['Ya udah deh, saya maafin.', 'Nah, gitu dong, sopan.'], tot: 'Ga mempan tot tot, Pak!', kabur: 'Woi, malah kabur!',
    motor: ['Woi, turun! Saya hampir jatuh!', 'Hampir nyungsep nih! Turun!', 'Main serempet aja! Keluar!'], sabar: ['Sabar, sabar. Kita omongin baik-baik.', 'Tenang dulu ya, orangnya mau keluar.'],
    lagi: ['Lah, disenggol lagi?!', 'Baru aja dimaafin, kok nyenggol lagi?', 'Dua kali lho ini! Turun!'], maafLagi: ['Aduh, maaf lagi. Kali ini beneran hati-hati.', 'Maaf, saya keterlaluan. Semua kerusakannya saya ganti.'],
    ancam: ['Tiga kali, Pak! Tiga kali!', 'Turun! Jangan ngumpet di dalam!', 'Buka pintunya, woi!', 'Kami viralin nih, Pak!', 'Turun, atau mobilnya kami dorong ke kali!', 'Jangan kabur! Platnya sudah saya foto!', 'Ganti rugi, atau kami gedor sampai subuh!'],
    ampun: ['Ampun, Bapak Ibu! Saya salah. Semuanya saya ganti!', 'Maaf, Bapak Ibu! Mulai sekarang saya ikut antre!'], reda: ['Awas ya, jangan sampai empat kali!', 'Nah, gitu dong. Kami pegang janjinya!'],
    rekam: ['Rekam, rekam! Viral nih!', 'Live dulu, biar satu Konoha lihat!', 'Platnya kelihatan jelas, aman!', 'Ini masuk grup RT, pasti!', 'Videoin dari awal, buat bukti!'],
    sinis: ['Dikawal kok malah nyenggol?', 'Mentang-mentang pejabat!', 'Pajak kita buat begini, ya?', 'SIM-nya nembak kali, ya?', 'Giliran nyenggol, baru turun.', 'Sudah macet, nyenggol pula!', 'Tot tot doang yang kencang.'],
    belum: ['Minta maaf doang? Ganti rugi dong!', 'Besok paling diulang lagi.', 'Coba kalau ga direkam, mana mau turun.', 'Maaf melulu, belajar nyetir dulu!'],
    maaf: ['Maaf, saya yang salah. Kerusakannya saya ganti.', 'Mohon maaf. Harusnya kami antre juga.', 'Maaf ya. Biar saya yang tanggung perbaikannya.'],
  }, CELAH = 30; // jarak kosong antara motor patwal dan yang mencegat
  let cegatLagi = 0, cegatKe = 0; const satu = (a) => a[(Math.random() * a.length) | 0];
  // MAAF = urutan waktu permintaan maaf dari panggung, dalam tick sejak semuanya berhenti. ZONA = ruang di samping K 1 untuk orang yang turun.
  const MAAF = panggung?.maaf ?? null, SISA_CEGAT = 2300, ZONA = () => (s.amuk || s.maaf?.jenis.startsWith('amuk') ? 400 : 50), penyegat = () => s.lalu.find((l) => l.cegat?.fase === 'cegat'), dicegat = () => !!MAAF && !!(s.maaf || penyegat());
  function mulaiCegat(k, arah) {
    if (MAAF) { if (k.cegat?.fase === 'pergi') k.cegat = null; if (k.cegat || sisaJalan() < SISA_CEGAT) return; } // yang sudah dimintai maaf pun marah lagi kalau disenggol lagi
    else if (k.jenis === 'truk' || s.tick < cegatLagi || sisaJalan() < 2600 || s.lalu.some((l) => l.cegat) || (cegatKe && Math.random() > 0.65)) return;
    k.cegat = { fase: 'susul', t: 0, diam: 0, sisi: arah || 1, v: Math.max(0.5, s.kec - (k.g ?? 0)) }; k.belok = 0; k.minggir = 0; if (MAAF && s.teksT < 30) pesan('Yang disenggol ga terima!');
  }
  function lepasCegat(k, teks, baik) {
    const c = k.cegat; if (c.fase === 'pergi') return; k.marah = 0; k.g = s.kec - c.v; if (c.fase === 'susul') { k.cegat = null; return; }
    c.fase = 'pergi'; c.t = 0; cegatLagi = s.tick + (MAAF ? 90 : 600);
    if (teks) omel(k, teks, 130, baik);
  }
  const lebarDua = (k, l) => (LEBAR[k.jenis] + LEBAR[l.jenis]) / 2;
  // Versi 3D: pasti sampai di depan. Yang belum gilirannya menunggu di samping, dan yang menghalangi jalannya ikut maju memberi ruang.
  function susulPasti(k, c, kec, dy, h, depan) {
    if (c.t > 3600) { k.cegat = null; return { mauV: kec, mauX: k.x }; } // jaring pengaman: satu menit tidak dapat jalan juga
    const samping = dy + h > KAWAL.a - 8 && dy - h < BARIS.b, lega = (sisi) => Math.abs(tepi(k, sisi) - s.x) >= LEBAR[k.jenis] / 2 + 35; // cukup ruang di antara motor patwal dan tepi jalan
    if (samping) c.sisi = Math.sign(k.x - s.x) || c.sisi; else if (dy < 0 && !lega(c.sisi) && lega(-c.sisi)) c.sisi = -c.sisi;
    c.sempit = samping && !lega(c.sisi); // K 1 bergeser sedikit memberi ruang (lihat langkah)
    const lepas = dy - h > BARIS.b + 10, giliran = !s.maaf && s.tick >= cegatLagi && !s.lalu.some((l) => l !== k && l.cegat && (l.cegat.fase !== 'susul' || (l.cegat.potong && !c.potong))), tuju = depan + (giliran ? 14 : 40);
    c.potong = lepas && giliran && dy < depan + 80;
    const mauX = c.potong ? s.x : tepi(k, c.sisi); let mauV = kec + jepit((tuju - dy) * 0.05, dy > tuju + 60 ? -2.6 : -0.5, 2.8);
    for (const l of s.lalu) if (l !== k) {
      const dekat = Math.abs(l.x - k.x) < lebarDua(k, l) + 2, sela = k.y - l.y - (PANJANG[k.jenis] + PANJANG[l.jenis]) / 2;
      if (l.y < k.y && dekat && sela < 36) mauV = Math.min(mauV, (l.cegat?.v ?? Math.max(0, kec - (l.g ?? 0))) + (sela - 12) * 0.05);
      if (!l.cegat && l.y < k.y && sela < 150 && (dekat || Math.abs(l.x - mauX) < lebarDua(k, l) + 4)) l.desak = s.tick + 20;
    }
    for (const b of BADAN) if (Math.abs(k.x - b.x) < jarakX(k, b) + 2 && !diDepan(k, b)) { const sela = b.a - dy - h; if (sela > -20) mauV = Math.min(mauV, kec + (sela - 12) * 0.05); }
    if (terjepit(k, dy, h, c.v)) return { mauV: -0.9, mauX: k.x };
    const belakang = KAWAL.a - 8 - dy - h; if (dicegat() && belakang > -12 && Math.abs(k.x - s.x) < LEBAR[k.jenis] / 2 + ZONA()) mauV = Math.min(mauV, Math.max(0, belakang * 0.05)); // ada orang di jalan: tunggu di belakang mobil pengawal
    if (c.potong && Math.abs(k.x - s.x) < 16) { c.fase = 'cegat'; c.t = c.tunggu = 0; c.x = s.x; cegatKe++; klaksonWarga(k); omel(k, satu(k.dimaafi ? CEGAT.lagi : k.jenis === 'motor' ? CEGAT.motor : CEGAT.henti), 1e4); pesan('Dicegat! Turun, minta maaf'); s.teksT = 130; }
    return { mauV: Math.max(0, mauV), mauX };
  }
  // Ada orang yang mau turun, tapi kendaraan ini berhenti di samping iring-iringan dan tidak bisa maju: mundur pelan sampai di belakang mobil pengawal.
  function terjepit(k, dy, h, v) {
    const disitu = dicegat() && dy + h > KAWAL.a - 8 && dy - h < 62 && Math.abs(k.x - s.x) < LEBAR[k.jenis] / 2 + ZONA(); if (!disitu) return (k.jepitT = 0) > 0;
    if (k.jepitT < 25) { k.jepitT = Math.abs(v) < 0.3 ? k.jepitT + 1 : 0; return false; }
    return !s.lalu.some((l) => l !== k && l.y > k.y && Math.abs(l.x - k.x) < lebarDua(k, l) + 2 && l.y - k.y - (PANJANG[k.jenis] + PANJANG[l.jenis]) / 2 < 10);
  }
  // tidak ada kendaraan lain di samping K 1 dan di samping mobil pengawalnya, jadi aman buat turun
  const sampingKosong = (k) => !s.lalu.some((l) => { const dy = 218 - l.y, h = PANJANG[l.jenis] / 2; return l !== k && dy + h > KAWAL.a && dy - h < 62 && Math.abs(l.x - s.x) < LEBAR[l.jenis] / 2 + ZONA(); });
  const ucap = (siapa, teks, t) => { bunyi.nada(siapa === 'pejabat' ? 196 : 247, 0.08, 0, 0.04, 'triangle'); s.celoteh = [...s.celoteh.filter((c) => c.siapa !== siapa).slice(-2), { k: { x: s.x, y: 218, jenis: 'orang' }, teks, siapa, t }]; };
  let ancamLalu = -1; const teriak = (ke, teks, t, baik = false) => { if (!baik) { bunyi.nada(262 + ke * 40, 0.07, 0, 0.045, 'square'); bunyi.nada(220 + ke * 40, 0.12, 0.08, 0.045, 'square'); } s.celoteh = [...s.celoteh.filter((c) => c.ke !== ke).slice(-2), { k: { x: s.x, y: 218, jenis: 'orang' }, teks, siapa: 'warga', ke, t, baik }]; }; // ke = warga nomor berapa
  let komenLalu = ''; const komentar = (ke, daftar) => { let teks; do teks = satu(daftar); while (teks === komenLalu); komenLalu = teks; bunyi.nada(300 + (ke % 3) * 46, 0.06, 0, 0.03, 'triangle'); bunyi.nada(250 + (ke % 3) * 46, 0.09, 0.07, 0.03, 'triangle'); s.celoteh = [...s.celoteh.filter((c) => c.siapa !== 'penonton').slice(-2), { k: { x: s.x, y: 218, jenis: 'orang' }, teks, siapa: 'penonton', ke, t: 128 }]; }; // orang yang menonton, satu per satu
  // Pejabat turun dan minta maaf. Geraknya digambar panggung mengikuti s.maaf.t, di sini cuma bunyi, ucapan, dan kapan semuanya jalan lagi.
  function urusMaaf() {
    const m = s.maaf; if (!m || s.screen !== 'PLAYING') return; const w = MAAF[m.jenis], t = ++m.t, c = m.k.cegat;
    if (!c && t < w.lepas) { s.maaf = null; return; }
    if (w.gedor && t >= w.gedor[0] && t < w.gedor[1] && (t - w.gedor[0]) % w.jeda === 0) { bunyi.nada(92, 0.09, 0, 0.13, 'triangle'); bunyi.nada(148, 0.05, 0.012, 0.06, 'square'); s.benturan = Math.max(s.benturan, 0.2); }
    if (w.massa) { // pukulan warga lain tidak berbarengan, jadi bunyinya sahut-sahutan
      if (t > w.massa[1] && t < w.reda + 20 && Math.random() < 0.14) bunyi.nada(70 + Math.random() * 60, 0.08, 0, 0.1, 'triangle');
      if (t === 1) { for (const q of s.celoteh) q.t = Math.min(q.t, 100); pesan('Warga ngamuk!'); s.teksT = 170; [392, 330, 392, 330].forEach((f, i) => bunyi.nada(f, 0.14, i * 0.16, 0.05, 'sawtooth')); }
      if (t >= 110 && t < w.pintu && (t - 110) % 62 === 0) { ancamLalu = (ancamLalu + 1 + ((Math.random() * 3) | 0)) % CEGAT.ancam.length; teriak(((t - 110) / 62) % 4, CEGAT.ancam[ancamLalu], 118); }
      if (t === w.luluh + 138) teriak(0, satu(CEGAT.reda), 150, true);
    }
    if (t === w.pintu || t === w.tutup) bunyi.nada(t === w.pintu ? 180 : 120, 0.07, 0, 0.08, 'triangle');
    for (const [n, ke] of w.komentar) if (t === n) komentar(ke, t > w.salam[0] ? CEGAT.belum : [0, 1, 4, 5].includes(ke) ? CEGAT.rekam : CEGAT.sinis);
    if (t === w.sabar) ucap('pengawal', satu(CEGAT.sabar), 130);
    if (t === w.bicara) { s.celoteh = s.celoteh.filter((q) => q.k !== m.k); ucap('pejabat', satu(w.massa ? CEGAT.ampun : m.k.dimaafi ? CEGAT.maafLagi : CEGAT.maaf), w.luluh - w.bicara + 30); } // yang marah diam dulu, mendengarkan
    if (t === w.luluh) { c.luluh = true; m.k.marah = 0; omel(m.k, satu(CEGAT.luluh), 130, true); [523, 659].forEach((f, i) => bunyi.nada(f, 0.09, i * 0.09, 0.04, 'triangle')); }
    if (t === w.lepas) { if (w.massa) { s.berturut = tertibT = 0; s.amuk = false; for (const l of s.lalu) if (l !== m.k && l.cegat?.fase === 'susul') { l.cegat = null; l.marah = 0; l.dimaafi = true; } } lepasCegat(m.k, null); m.k.dimaafi = true; m.k.kebal = 0; }
    if (t >= w.selesai) { s.maaf = null; cegatLagi = s.tick + 90; }
  }
  function aturCegat(k, kec) {
    const c = k.cegat, h = PANJANG[k.jenis] / 2, dy = 218 - k.y, depan = BARIS.b + CELAH + h; let mauV, mauX = k.x, belok = 0; c.t++;
    if (MAAF && c.fase === 'susul') { ({ mauV, mauX } = susulPasti(k, c, kec, dy, h, depan)); if (!k.cegat) return; }
    else if (c.fase === 'susul') { // lewat samping sampai lepas dari motor patwal, baru memotong ke tengah
      const lepas = dy - h > BARIS.b + 10; mauX = lepas ? s.x : tepi(k, c.sisi); mauV = kec + jepit((depan + 14 - dy) * 0.05, -0.5, 2.8);
      for (const l of s.lalu) if (l !== k && l.y < k.y && Math.abs(l.x - k.x) < lebarDua(k, l) + 2) { const sela = k.y - l.y - (PANJANG[k.jenis] + PANJANG[l.jenis]) / 2; if (sela < 36) mauV = Math.min(mauV, (l.cegat?.v ?? laju(l)) + (sela - 12) * 0.05); }
      for (const b of BADAN) if (Math.abs(k.x - b.x) < jarakX(k, b) + 2 && !diDepan(k, b)) { const sela = b.a - dy - h; if (sela > -20) mauV = Math.min(mauV, kec + (sela - 12) * 0.05); } // belum ada celah: ikut di belakangnya dulu
      if (lepas && Math.abs(k.x - s.x) < 16) { c.fase = 'cegat'; c.t = 0; c.x = s.x; cegatKe++; klaksonWarga(k); omel(k, satu(CEGAT.henti), 1e4); pesan(s.larang > 0 ? 'Waduh, dicegat!' : 'Dicegat! Coba dada biar adem'); }
      else if (c.t > 480 || dy < -170) return lepasCegat(k);
    } else if (c.fase === 'cegat') {
      mauV = 0; mauX = c.x += jepit((s.x - c.x) * 0.02, -0.8, 0.8); belok = c.sisi * (k.jenis === 'motor' ? 0.95 : 0.5); if (c.v < 0.12) c.diam++; k.marah = s.tick + 60;
      if (input.sirine && s.energi > 0 && !c.tot && !c.luluh) { c.tot = true; omel(k, CEGAT.tot, 1e4); klaksonWarga(k); }
      if (MAAF) { // berdiri melintang sampai pejabatnya selesai minta maaf (urusMaaf)
        belok = c.sisi * { motor: 0.95, truk: 0.3 }[k.jenis] || c.sisi * 0.5; if (c.luluh) k.marah = 0;
        if (!s.maaf && c.v < 0.12 && s.kec < 0.06 && s.dada <= 0 && (!s.asasin || s.asasin.sudah) && (sampingKosong(k) || ++c.tunggu > 480)) { s.maaf = { k, jenis: s.amuk && MAAF.amuk ? (k.jenis === 'motor' ? 'amuk' : 'amukMobil') : k.jenis === 'motor' ? 'motor' : 'mobil', t: 0 }; s.amuk = false; }
      } else if (c.t > 40 && Math.abs(s.x - k.x) > lebarDua(k, k) / 2 + BARIS.w + 2) lepasCegat(k, CEGAT.kabur);
      else if (s.dada > 0 && !s.noda && c.diam > 104 && LAMA_DADA - s.dada > 50) { if (!c.luluh) { c.luluh = true; omel(k, satu(CEGAT.luluh), 150, true); c.diam = Math.max(c.diam, k.jenis === 'motor' ? 110 : 220); } }
      if (!MAAF && c.fase === 'cegat' && c.diam > (k.jenis === 'motor' ? 160 : 312)) lepasCegat(k, c.luluh ? null : satu(CEGAT.pergi));
    } else {
      mauV = laju(k) + 1.5; if (dy > depan + 110 || c.t > 260) { k.cegat = null; k.belok = 0; if (!MAAF) k.kebal = s.tick + 200; k.minggir = s.tick + 320; k.tuju = null; k.g = kec - c.v; return; }
    }
    c.v += jepit(mauV - c.v, -0.055, c.fase === 'susul' ? 0.09 : 0.03); k.g = kec - c.v; k.y += k.g;
    k.belok = (k.belok ?? 0) + jepit((belok - (k.belok ?? 0)) * 0.06, -0.02, 0.02) * jepit(0.25 + c.v, 0, 1);
    geserSamping(k, jepit((mauX - k.x) * 0.06, -2.3, 2.3) * jepit(0.05 + c.v / 1.6, 0, 1));
  }
  let tepiT = 0; // supaya motor patwalnya mulai menepi pelan-pelan
  function gerakIring() {
    const usai = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', kena = geserBadan(K1, s.x); s.x = K1.x;
    const lapor = (k, b) => { if (k && s.screen === 'PLAYING' && !(s.kec < 0.3 && dicegat())) senggol(k, Math.sign(k.x - b.x) || 1, b); };
    lapor(kena, K1); if (kena) s.vx = 0;
    // di akhir permainan dan di depan gerbang, dua motor patwal menepi supaya K 1 bisa lewat
    for (const b of [KAWAL, P0, P1]) { b.xl = b.x; const tepikan = b !== KAWAL && (usai || s.tiba === 2); lapor(geserBadan(b, b.x + (s.x + (tepikan ? Math.sign(b.geser) * (s.tiba ? 80 : 92) : b.geser) - b.x) * (tepikan ? (s.tiba ? 0.035 : 0.05) * Math.min(1, ++tepiT / 100) : b.lekas)), b); } if (!usai && s.tiba !== 2) tepiT = 0;
    if (P1.x - P0.x < 20) lapor(geserBadan(P0, P1.x - 20), P0);
    BARIS.x = (P0.x + P1.x) / 2; BARIS.w = (P1.x - P0.x) / 2 + 6;
  }
  // jaring pengaman: kalau masih ada yang bersinggungan, pisahkan sedikit demi sedikit
  function pisahkan() {
    const tahanL = infoLampuTahan();
    for (let putaran = 0; putaran < 3; putaran++) {
      for (let i = 0; i < s.lalu.length; i++) for (let j = i + 1; j < s.lalu.length; j++) {
        const p = s.lalu[i], q = s.lalu[j];
        if (p.belokAkhir || q.belokAkhir) continue;
        const dx = q.x - p.x, dy = q.y - p.y, ox = (LEBAR[p.jenis] + LEBAR[q.jenis]) / 2 + 1 - Math.abs(dx), oy = (PANJANG[p.jenis] + PANJANG[q.jenis]) / 2 + 3 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy && !p.belokAkhir && !q.belokAkhir) { const a = Math.sign(dx) || 1, n = Math.min(ox / 2, 1.4); p.x = Math.max(18, p.x - a * n); q.x = Math.min(222, Math.max(18, q.x + a * n)); if (p.x > 222) p.x = 222; }
        const depan = dy > 0 ? p : q, belakang = dy > 0 ? q : p, n = Math.min(oy, ox < oy ? 0.8 : 3);
        const hDepan = PANJANG[depan.jenis] / 2;
        const kenaGaris = tahanL && (depan.y - hDepan) >= tahanL.yGaris - 2 && (depan.y - hDepan - n) < tahanL.yGaris;
        if (harusMaju(depan) && !kenaGaris) depan.y -= n; else if (!tahanL || (belakang.y - PANJANG[belakang.jenis] / 2) < 380) belakang.y += n; // di depan kita: yang depan maju; kecuali tertahan lampu merah
      }
      for (const k of s.lalu) for (const b of BADAN) {
        if (!sejajar(k, b)) continue; const dx = k.x - b.x, ox = jarakX(k, b) - Math.abs(dx); if (ox <= 0) continue;
        if (ox > 1.5 && s.screen === 'PLAYING' && s.tick - setirT < 50) senggol(k, Math.sign(dx) || 1, b); // kesenggol karena kita yang belok
        const dy = 218 - k.y, h = PANJANG[k.jenis] / 2, maju = b.b - (dy - h), mundur = dy + h - b.a;
        const tahanK = tahanL && (k.y - h) >= tahanL.yGaris - 2 && (k.y - h) < tahanL.yGaris + 600;
        if (tahanK && k.y > 260) continue; // jangan pernah mendorong kendaraan yang sedang berhenti lampu merah keluar kamera hingga menghilang
        if (ox < Math.min(maju, mundur)) { if (!tahanK) k.x += (Math.sign(dx) || 1) * Math.min(ox, 0.9); }
        else if (diDepan(k, b) && !tahanK) k.y -= Math.min(maju, 3);
        else if (!tahanK) k.y += Math.min(mundur, 3);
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
  // geser halus ke samping, tidak menyenggol kendaraan di sebelah dan tidak masuk ke iring-iringan. Mengembalikan 0 kalau jalannya tertutup.
  function geserSamping(k, mau) {
    for (const l of s.lalu) if (l !== k && rapat(k, l)) { const d = l.x - k.x, min = lebarDua(k, l) + 3; if (Math.abs(d) < min + 5 && d * mau > 0) mau = 0; }
    for (const b of BADAN) if (sejajar(k, b, 10) && Math.abs(k.x - b.x) < jarakX(k, b) + 4 && (b.x - k.x) * mau > 0) mau = 0;
    if (mau === 0 && k.vx) k.vx *= 0.5;
    k.vx = (k.vx || 0) + (mau - (k.vx || 0)) * 0.2; k.x += k.vx; return mau;
  }
  // mendekati pertigaan akhir (Balai Warga): berhenti di lampu merah, lalu belok kiri/kanan (tidak mengarah ke gedung)
  function aturAkhir(k, kec) {
    const yGerbang = 218 - sisaJalan(), yGaris = yGerbang + 250, h = PANJANG[k.jenis] / 2;
    if (!k.parkir) {
      const sisi = Math.abs(k.x - 120) < 28 ? (s.lalu.indexOf(k) % 2 ? 1 : -1) : (k.x < 120 ? -1 : 1);
      k.parkir = { sisi, v: k.cegat?.v ?? Math.max(0, kec - (k.g ?? 0)) };
      if (k.cegat) { for (const c of s.celoteh) if (c.k === k) c.t = Math.min(c.t, 60); k.cegat = null; }
    }
    const p = k.parkir, sisi = p.sisi, lepasGaris = k.belokAkhir || (k.y - h < yGaris - 16);
    if (!lepasGaris && !s.akhirHijau) {
      const jarakGaris = k.y - h - yGaris;
      let mauV = jarakGaris <= 4 ? 0 : Math.min(laju(k), Math.sqrt(0.012 * jarakGaris), jarakGaris * 0.035);
      for (const m of s.lalu) if (m !== k && !m.belokAkhir && m.y < k.y && k.y - m.y < 180 && Math.abs(m.x - k.x) < lebarDua(k, m) + 3) {
        const sela = (k.y - h) - (m.y + PANJANG[m.jenis] / 2);
        mauV = Math.min(mauV, sela <= 14 ? 0 : Math.max(0, (kec - (m.g ?? kec)) + (sela - 14) * 0.04));
      }
      p.v += jepit(mauV - p.v, -0.065, 0.03);
      k.g = kec - p.v;
      if (k.y + k.g - h < yGaris) { k.y = yGaris + h; k.g = kec; } else k.y += k.g;
      const lajurTuju = pusat(sisi < 0 ? 0 : 2);
      if (Math.abs(k.x - 120) < 28) geserSamping(k, jepit((lajurTuju - k.x) * 0.06, -1.8, 1.8) * Math.min(1, 0.25 + p.v));
      return;
    }
    // sudah melewati garis atau lampu hijau: terus maju lalu belok kiri/kanan ke jalan melintang
    if (k.y <= yGerbang + 225) k.belokAkhir = true;
    if (k.belokAkhir) {
      const yTujuan = yGerbang + (sisi > 0 ? 156 : 85), majuBelok = Math.max(0, k.y - yTujuan);
      const prop = 1 - Math.min(1, majuBelok / 85);
      p.v = Math.min(laju(k) * 1.15, p.v + 0.045);
      k.belok = (k.belok ?? 0) + ((-sisi * (Math.PI / 2)) - (k.belok ?? 0)) * 0.14;
      k.vx = (k.vx || 0) + (sisi * p.v * (0.35 + 0.65 * prop) - (k.vx || 0)) * 0.16;
      k.x += k.vx * 1.45;
      const vMaju = Math.max(0, Math.min(p.v, (k.y - yTujuan) * 0.08));
      k.g = kec - vMaju;
      k.y += k.g + jepit(yTujuan - k.y, -2.5, 2.5) * 0.18 * prop;
      if (k.y < yGerbang + 72) k.y = yGerbang + 72;
      if (Math.abs(k.x - 120) > 1650) { k.libur = true; k.y = -60000; k.yl = undefined; }
    } else {
      let mauV = laju(k);
      for (const m of s.lalu) if (m !== k && !m.belokAkhir && m.y < k.y && k.y - m.y < 160 && Math.abs(m.x - k.x) < lebarDua(k, m) + 3) {
        const sela = (k.y - h) - (m.y + PANJANG[m.jenis] / 2);
        if (sela < 36) mauV = Math.min(mauV, Math.max(0, (kec - (m.g ?? kec)) + (sela - 12) * 0.04));
      }
      p.v += jepit(mauV - p.v, -0.05, 0.04);
      k.g = kec - p.v; k.y += k.g;
      const lajurTuju = pusat(sisi < 0 ? 0 : 2);
      geserSamping(k, jepit((lajurTuju - k.x) * 0.05, -1.5, 1.5) * Math.min(1, 0.15 + p.v));
    }
  }
  function atur(k, kec, didengar) {
    if (k.libur) return; if (s.gerbang !== null && (k.parkir || k.belokAkhir || k.y - (218 - sisaJalan()) < 1100)) return aturAkhir(k, kec); if (k.cegat && s.screen === 'PLAYING') return aturCegat(k, kec);
    const dy = 218 - k.y, berhenti = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', maju = berhenti ? kec : kec - laju(k);
    if (k.belok) k.belok = Math.abs(k.belok) < 0.004 ? 0 : k.belok * 0.95;
    let g = maju; const h = PANJANG[k.jenis] / 2;
    // berhenti di garis henti jika ada lampu merah/kuning aktif di depan (tetap patuh meski ada sirine/klakson)
    const tahanL = !berhenti && !k.cegat && !s.tiba ? infoLampuTahan() : null;
    const tahanGaris = !!(tahanL && (k.y - h >= tahanL.yGaris - 2) && (k.y - h < tahanL.yGaris + 600));
    // warga jalan di lajurnya sendiri; baru minggir kalau dengar sirine atau klakson, atau habis kesenggol (jangan geser saat berhenti lampu merah)
    if (tahanGaris) k.minggir = 0;
    else if (didengar && dy > -60 && dy < 700) { k.minggir = s.tick + 260; if (dy < 420) k.diusir = true; }
    const nurut = !tahanGaris && s.tick < (k.minggir || 0) && dy > -130, kaget = !tahanGaris && s.tick < (k.kebal || 0) + 60;
    if (nurut) {
      const jauhDari = k.tuju == null ? 0 : Math.abs(k.tuju - k.x);
      if (k.tuju == null || (s.tick % 15 === 0 && jauhDari > 3) || (diJalur(k) && jauhDari <= 3)) {
        k.tuju = cariCelah(k);
        if (k.tuju != null) k.lajur = Math.max(0, Math.min(2, Math.round((k.tuju - pusat(0)) / LAJUR))); // menetap di situ, tidak balik ke depan kita
      }
      k.tx = k.tuju ?? k.x;
    } else if (kaget) { const a = k.x < s.x ? -1 : 1; k.tx = a < 0 ? Math.min(tepi(k, -1), pusat(k.lajur)) : Math.max(tepi(k, 1), pusat(k.lajur)); }
    else { k.tuju = null; k.tx = tahanGaris ? k.x : pusat(k.lajur) + (k.geserX || 0); }
    if (tahanGaris) {
      const jarakGaris = k.y - h - tahanL.yGaris;
      const vGaris = jarakGaris <= 4 ? 0 : Math.min(laju(k), Math.sqrt(0.012 * jarakGaris), jarakGaris * 0.035);
      let vAntre = laju(k);
      for (const m of s.lalu) if (m !== k && m.y < k.y && k.y - m.y < 180 && Math.abs(m.x - k.x) < lebarDua(k, m) + 3) {
        const selaDepan = (k.y - h) - (m.y + PANJANG[m.jenis] / 2);
        vAntre = Math.min(vAntre, selaDepan <= 14 ? 0 : Math.max(0, (kec - (m.g ?? kec)) + (selaDepan - 14) * 0.04));
      }
      g = Math.max(g, kec - Math.min(vGaris, vAntre));
    }
    // disuruh minggir: ngebut sebentar sampai lepas dari motor patwal, baru pindah (kecuali tertahan lampu merah)
    if (nurut && !berhenti && !tahanGaris && dy - h > 20 && diJalur(k)) { const sela = dy - h - BARIS.b; g = Math.min(g, sela < 14 ? -2.2 : k.tuju == null || k.buntu ? -1.9 : sela < 40 ? -0.7 : 0.4); }
    if (!harusMaju(k)) { // di samping atau di belakang iring-iringan: mengerem kalau yang di depannya lebih pelan
      for (const m of s.lalu) if (m !== k && m.y < k.y && k.y - m.y < 170 && Math.abs(m.x - k.x) < (LEBAR[k.jenis] + LEBAR[m.jenis]) / 2 + 2) { const sela = k.y - m.y - (PANJANG[k.jenis] + PANJANG[m.jenis]) / 2; if (sela < 40) g = Math.max(g, (m.g ?? maju) + (sela < 14 ? 0.9 : 0)); }
    } else if (s.padat && !nurut) { // macet: yang di belakang mengerem, bukan mendorong yang di depannya
      for (const m of s.lalu) if (m !== k && m.y < k.y && k.y - m.y < 170 && Math.abs(m.x - k.x) < lebarDua(k, m) + 2) { const sela = k.y - m.y - (PANJANG[k.jenis] + PANJANG[m.jenis]) / 2; if (sela < 32) g = Math.max(g, (m.g ?? maju) + (sela < 9 ? 0.4 : 0)); }
    } else for (const l of s.lalu) if (l !== k && l.y > k.y && l.y - k.y < 170 && Math.abs(l.x - k.x) < (LEBAR[k.jenis] + LEBAR[l.jenis]) / 2 + 2) {
      const sela = l.y - k.y - (PANJANG[k.jenis] + PANJANG[l.jenis]) / 2; if (sela < 45) g = Math.min(g, (l.g ?? maju) - (sela < 14 ? 0.8 : 0)); // l lebih dekat ke kita: k ikut lajunya
    }
    if (MAAF && !berhenti) {
      if (s.tick < (k.desak || 0)) g = Math.min(g, kec - Math.max(laju(k), kec) - 2.2); // ada yang mau menyusul di belakangnya: ngebut sebentar
      const sela = KAWAL.a - 8 - dy - h; if (sela > -12 && sela < 170 && Math.abs(k.x - s.x) < LEBAR[k.jenis] / 2 + ZONA() && dicegat()) g = Math.max(g, kec - Math.max(0, sela * 0.05)); // ada orang di jalan: antre di belakang mobil pengawal
      if (terjepit(k, dy, h, kec - (k.g ?? 0))) g = kec + 0.9;
    }
    if (berhenti && dy > -80 && dy < 250) g = -2.6; // jalan di sekitar iring-iringan dikosongkan untuk warga
    for (const b of HADANG) { // di jalur yang sama dengan salah satu badan iring-iringan
      if (Math.abs(k.x - b.x) >= jarakX(k, b) + 2 || (b.baris && dy - h < 20)) continue;
      if (diDepan(k, b)) {
        if (!tahanGaris) { const sela = dy - h - b.b; if (sela < 14) g = Math.min(g, sela < 5 ? -0.8 : 0); } // di depan: jangan mundur ke arah kita
      } else {
        const sela = b.a - (dy + h); if (sela < 40) g = Math.max(g, sela < 8 ? 0.8 : 0); // di belakang: ikut antre
      }
    }
    if (tahanGaris) g = Math.min(g, kec); // kendaraan yang menunggu lampu merah tidak boleh berjalan mundur
    k.g = (k.g ?? g) + (g - (k.g ?? g)) * (tahanGaris ? 0.45 : 0.18);
    if (tahanGaris && k.y + k.g - h < tahanL.yGaris) { k.y = tahanL.yGaris + h; k.g = kec; } else k.y += k.g;
    // geser halus mengikuti kecepatan maju kendaraan (kendaraan diam tidak menggeser ke samping)
    const vK = Math.max(0, kec - k.g), skalaBelok = tahanGaris ? 0 : Math.min(1, vK / 0.5);
    const mau = geserSamping(k, jepit((k.tx - k.x) * (nurut ? 0.1 : 0.07), -2.7, 2.7) * skalaBelok);
    k.buntu = nurut && mau === 0 && Math.abs(k.tx - k.x) > 4; // jalan ke sampingnya tertutup
  }

  // petir energi di jalan: langsung nambah, lalu energi pulih 5x lebih cepat selama 6 detik
  let petirLagi = 260;
  function urusPetir(kec) {
    if (s.screen === 'PLAYING' && sisaJalan() > 1900 && (petirLagi -= kec) <= 0) { petirLagi = 1100 + Math.random() * 900; s.isi.push({ x: pusat((Math.random() * 3) | 0), y: panggung ? -900 : -30 }); }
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
    asasinT = !s.asasin && sisaJalan() > 2800 && Math.random() < peluang ? 12 + ((Math.random() * 20) | 0) : 0;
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
    const a = s.asasin = { jenis, jenisBalon: 'asasin', sisi, x: panggung ? 120 + sisi * 134 : sisi < 0 ? 14 : 226, y: 218 - 150 - s.kec * (BIDIK + w.terbang), yl: 218 - 150 - s.kec * (BIDIK + w.terbang + 1), fase: 'incar', t: 0, p: 0, terbang: w.terbang, lengkung: w.lengkung };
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

  // muncul lagi di ujung jalan, di lajur acak yang punya ruang
  function munculLagi(k) {
    k.cegat = null; k.belok = 0; k.marah = 0; if (k.tambahan && (!s.padat || sisaJalan() < 4200)) { k.pulang = true; return; } if (sisaJalan() < 4200) { k.libur = true; k.y = -60000 - Math.random() * 9e4; k.yl = undefined; return; } // di depan sudah gerbang Balai Warga
    k.muatan = muatanBaru(k.jenis); if (s.padat) return taruhPadat(k);
    const l = (Math.random() * 3) | 0;
    let paling = -JAUH;
    for (const m of s.lalu) if (m !== k && Math.abs(m.x - pusat(l)) < lebarDua(k, m) + 4) paling = Math.min(paling, m.y - (PANJANG[m.jenis] + PANJANG[k.jenis]) / 2 - 45);
    k.y = paling - (40 + Math.random() * 190); k.lajur = l;
    const tahanL = infoLampuTahan();
    if (tahanL && k.y > tahanL.ySimpang - 170 && k.y < tahanL.yGaris + 40) k.y = tahanL.ySimpang - 190 - Math.random() * 90;
    segarkan(k);
  }
  function segarkan(k) {
    k.geserX = k.lajur % 1 !== 0 ? 0 : (Math.random() - 0.5) * (k.jenis === 'motor' ? 14 : 6);
    k.x = k.tx = pusat(k.lajur) + k.geserX; k.v = k.v0 = 0.82 + Math.random() * 0.62; k.tuju = null; k.vx = 0; k.g = undefined; k.lolos = k.kotor = k.diusir = k.memberi = k.dimaafi = false; k.minggir = k.kebal = k.antre = 0; k.yl = undefined;
  }

  // ===== Macet ala Jakarta (versi 3D) =====
  // Di tiga ruas jalan lalu lintasnya padat: mobil berderet rapat di semua lajur, motor nyelip di garis antarlajur dan menyusul dari belakang.
  // panggung.padat = banyak kendaraan tambahan yang sanggup digambar. Tanpa itu (V2 anime) jalannya selalu lancar.
  const SELIP = [0.5, 1.5], PINGGIR = [-0.66, 2.66]; let ruas = [], padatT = 0, diTengah = false;
  function jadwalPadat() { ruas = panggung?.padat ? [[360, 340], [1980, 380], [3650, 380]].map(([dari, panjang]) => { const a = dari + Math.random() * 150; return [a, a + panjang + Math.random() * 100]; }) : []; s.padat = diTengah = false; padatT = 0; }
  const jenisPadat = () => { const r = Math.random(); return r < 0.5 ? 'motor' : r < 0.84 ? 'mobil' : r < 0.95 ? 'angkot' : 'truk'; };
  // taruh di salah satu antrean dengan jarak & posisi acak agar tata letak selalu berbeda
  function taruhPadat(k) {
    if (k.jenis === 'motor' && s.kec < 2.3 && Math.random() < 0.65) { // menyusul dari belakang lewat pinggir jalan
      const l = PINGGIR[(Math.random() * 2) | 0], yK = k.y; k.y = LEWAT - 6; if (kosong(k, pusat(l))) { k.lajur = l; segarkan(k); k.v = k.v0 = 1.4 + Math.random() * 0.4; k.lolos = true; return; } k.y = yK;
    }
    const kandidat = acakUrutan(k.jenis === 'motor' ? [0.46, 1.54, 0, 1, 2] : [0, 1, 2]).map((l) => {
      let y = -JAUH;
      for (const m of s.lalu) if (m !== k && Math.abs(m.x - pusat(l)) < lebarDua(k, m)) y = Math.min(y, m.y - (PANJANG[m.jenis] + PANJANG[k.jenis]) / 2 - 12);
      return { l, y };
    }).sort((a, b) => b.y - a.y);
    const pilihan = kandidat[Math.random() < 0.68 || kandidat.length < 2 ? 0 : 1];
    k.lajur = pilihan.l + (k.jenis === 'motor' ? (Math.random() - 0.5) * 0.14 : 0);
    k.y = pilihan.y - Math.random() * (k.jenis === 'motor' ? 75 : Math.random() < 0.2 ? 120 : 42);
    segarkan(k);
  }
  function urusPadat() {
    const ada = !s.tiba && ruas.some(([a, b]) => s.jarak > a && s.jarak < b);
    if (ada && !s.padat) { s.padat = true; const baru = [...s.lalu]; s.lalu = baru; for (let i = s.lalu.filter((k) => k.tambahan).length; i < panggung.padat; i++) { const k = kendaraan(0, 0, jenisPadat()); k.tambahan = true; taruhPadat(k); baru.push(k); } }
    else if (!ada && s.padat) s.padat = false;
    for (const k of s.lalu) { k.v0 ??= k.v; k.v += (k.v0 * (s.padat ? (k.jenis === 'motor' ? 0.85 : 0.55) : 1) - k.v) * 0.012; }
    if (s.lalu.some((k) => k.pulang)) s.lalu = s.lalu.filter((k) => !k.pulang);
    // sudah di tengah kemacetan: klakson sahut-sahutan pelan, sesekali ada yang mengeluh
    const dekat = s.lalu.filter((k) => k.y > -420 && k.y < 300), ramai = dekat.length > (diTengah ? 7 : 11);
    if (ramai !== diTengah) { diTengah = ramai; if (!s.maaf) pesan(ramai ? 'Waduh, macet!' : 'Nah, lancar lagi'); }
    if (!diTengah || --padatT > 0 || dicegat()) return; padatT = 50 + Math.random() * 150; const k = dekat[(Math.random() * dekat.length) | 0];
    bunyi.nada({ mobil: 370, motor: 620, angkot: 330, truk: 185 }[k.jenis], 0.09, 0, 0.016); if (Math.random() < 0.5) bunyi.nada({ mobil: 415, motor: 560, angkot: 311, truk: 196 }[k.jenis], 0.14, 0.14, 0.016);
    if (Math.random() < 0.16 && k.y > -140 && k.y < 190 && !s.celoteh.length) s.celoteh = [{ k, teks: MENGELUH[k.jenis][(Math.random() * MENGELUH[k.jenis].length) | 0], t: 130, baik: true }];
  }
  const MENGELUH = { mobil: ['Macet lagi, macet lagi...', 'Tau gitu naik kereta.', 'Udah sejam, baru segini.'], motor: ['Permisi, numpang lewat!', 'Nyelip dikit, Bang!', 'Orderan saya telat nih!'], angkot: ['Sabar ya, Bu, macet!', 'Kampus, kampus, masih muat!'], truk: ['Pelan-pelan, muatan penuh!'] };


  // ===== 2 Lampu Merah (Perempatan & Pertigaan) =====
  const HENTI_LAMPU = 260;
  const SORAK_WARGA = [
    'Huuuu! Lampu merah diterobos!',
    'Warga aja ngantre, Pak!',
    'Mentang-mentang pejabat!',
    'Viralin nih, nerobos lampu merah!',
  ];
  const PUJI_LAMPU = [
    'Mantap, Pak! Ikut antre lampu merah!',
    'Nah gitu dong, pejabat teladan!',
    'Tertib lalu lintas, sehat terus Pak!',
  ];
  const NABRAK_ORANG = [
    'Aduh! Nabrak orang di zebra cross!',
    'Woii! Lampu merah malah nabrak!',
    'Hampir ketabrak! Mata dipakai, Pak!',
  ];
  const NABRAK_LINTAS = [
    'Woii! Lampu merah diterobos malah nabrak!',
    'Tabrakan woi! Ini lagi lampu hijau kami!',
    'Berhenti! Nabrak kendaraan orang!',
  ];
  function infoLampuTahan() {
    const cp = s.lampuList.find((c) => !c.selesai && c.warna !== 'hijau');
    if (cp) {
      const rLampu = cp.gulir - s.gulir;
      if (rLampu >= -80 && rLampu <= 1800) {
        const ySimpang = 218 - rLampu;
        return { cp, rLampu, ySimpang, yGaris: ySimpang + 136 };
      }
    }
    if (s.gerbang !== null && !s.akhirHijau) {
      const rLampu = s.gerbang - s.gulir;
      if (rLampu >= -80 && rLampu <= 1800) {
        const ySimpang = 218 - rLampu;
        return { cp: null, akhir: true, rLampu, ySimpang, yGaris: ySimpang + 250 };
      }
    }
    return null;
  }
  function siapkanIsiSimpang(cp, ySimpang) {
    if (cp.penyeberang) return;
    cp.penyeberang = [
      { id: 0, nomor: 12, dz: 115, x: 16 + Math.random() * 14, arah: 1, v: 0.46 + Math.random() * 0.12, y: ySimpang + 115, xl: 20, yl: ySimpang + 115, vx: 0, selesai: false, kesenggol: false, jatuhT: 0, arahKena: 1, jenis: 'orang' },
      { id: 1, nomor: 27, dz: 115, x: 210 + Math.random() * 14, arah: -1, v: 0.45 + Math.random() * 0.12, y: ySimpang + 115, xl: 215, yl: ySimpang + 115, vx: 0, selesai: false, kesenggol: false, jatuhT: 0, arahKena: -1, jenis: 'orang' },
      { id: 2, nomor: 43, dz: -115, x: 18 + Math.random() * 14, arah: 1, v: 0.44 + Math.random() * 0.12, y: ySimpang - 115, xl: 22, yl: ySimpang - 115, vx: 0, selesai: false, kesenggol: false, jatuhT: 0, arahKena: 1, jenis: 'orang' },
      { id: 3, nomor: 58, dz: -115, x: 208 + Math.random() * 14, arah: -1, v: 0.44 + Math.random() * 0.12, y: ySimpang - 115, xl: 212, yl: ySimpang - 115, vx: 0, selesai: false, kesenggol: false, jatuhT: 0, arahKena: -1, jenis: 'orang' },
    ];
    cp.lintasSimpang = ['mobil', 'angkot', 'motor', 'mobil'].map((jenis, i) => ({
      id: i, jenis, p: -30 - (i >> 1) * 28 + (i % 2) * 14, v: 7.0,
      arah: i % 2 ? -1 : 1, zM: i % 2 ? -3.6 : 3.6,
      xm: 0, zm: 0, ry: 0, x: 120, y: ySimpang, xl: 120, yl: ySimpang,
      oleng: 0, marah: 0, kesenggol: false,
    }));
  }
  function jadwalLampu() {
    s.lampuMerah = null; s.terobos = s.lampuTunggu = s.terobosT = s.lecet = 0; s.nodaMobil = []; s.lemparMobil = [];
    s.lampuList = [0, 1].map((idx) => {
      const targetM = idx === 0 ? 1420 + Math.random() * 180 : 3080 + Math.random() * 200;
      const targetG = s.gulir + targetM * 8 * skala;
      const gulir = panggung?.simpang ? panggung.simpang(targetG) : targetG;
      const jenis = idx === 0 ? (Math.random() < 0.5 ? 'pertigaan-kanan' : 'pertigaan-kiri') : 'perempatan';
      return { idx, jenis, gulir, warna: 'merah', selesai: false, terobos: false, penyeberang: null, lintasSimpang: null };
    });
  }
  function terobosLampu() {
    const lm = s.lampuMerah; if (!lm || lm.fase !== 'tunggu') return;
    lm.fase = 'terobos';
    s.terobos++; s.terobosT = 135;
    tambahProtes(14);
    bunyi.sorakan();
    const ySimpang = 218 - (lm.gulir - s.gulir);
    const barang = acakUrutan(['telur', 'tomat', 'sandal']);
    if (lm.akhir) {
      s.akhirPutus = true;
      s.tiba = 2; s.masukT = 0;
      pesan('Motong jalan! Warga menyoraki & melempar mobil!');
    } else {
      const cp = s.lampuList[lm.idx]; if (!cp) return;
      cp.terobos = true;
      pesan('Warga menyoraki & melempar mobil!');
    }
    s.teksT = 160;
    const yAsal = lm.akhir ? ySimpang + 215 : ySimpang + 108;
    for (let i = 0; i < 3; i++) {
      const sisi = i % 2 === 0 ? -1 : 1;
      s.lemparMobil.push({ idx: lm.idx, jenis: barang[i], sisi, x0: 120 + sisi * (126 + i * 5), y0: yAsal + i * 10, t: -i * 9, dur: 25, sudah: false });
      s.celoteh = [...s.celoteh.slice(-1), { k: { x: 120 + sisi * 130, y: yAsal - 4 + i * 12, jenis: 'orang' }, teks: SORAK_WARGA[(lm.idx * 2 + i) % SORAK_WARGA.length], t: 150 }];
    }
    for (const k of s.lalu) if (k.y < 220 && k.y > ySimpang - 80) k.minggir = s.tick + 240;
  }
  function cekTabrakLintas(q, dapatSenggol) {
    if (!dapatSenggol || q.kesenggol || Math.abs(q.xm) >= 9.5 || s.screen !== 'PLAYING') return;
    const hw = LEBAR[q.jenis] / 2, hl = PANJANG[q.jenis] / 2, cs = Math.abs(Math.cos(q.ry)), sn = Math.abs(Math.sin(q.ry));
    const hx = hl * sn + hw * cs, hy = hl * cs + hw * sn;
    for (const b of BADAN) {
      if (Math.abs(q.x - b.x) < hx + b.w && Math.abs(218 - q.y - (b.a + b.b) / 2) < hy + (b.b - b.a) / 2) {
        q.kesenggol = true; q.oleng = Math.sign(q.x - b.x) || 1; q.v *= 0.15; q.marah = s.tick + 240;
        s.senggolan++; s.berturut++; tertibT = 0; s.benturan = 1; s.kec *= 0.45;
        tambahProtes(20); klaksonWarga(q); bunyi.nada(95, 0.14, 0, 0.13, 'triangle');
        s.celoteh = [...s.celoteh.slice(-1), { k: q, teks: satu(NABRAK_LINTAS), t: 150 }];
        pesan('Nabrak kendaraan di simpang!'); s.teksT = 150;
        if (s.berturut === 2) { pesan('Sekali lagi, warga ngamuk!'); s.teksT = 130; } else if (s.berturut > 2 && !s.maaf) s.amuk = true;
        break;
      }
    }
  }
  function urusIsiSimpang(cp, ySimpang, dt, rCp = 0) {
    siapkanIsiSimpang(cp, ySimpang);
    const merah = cp.warna === 'merah', bolehNyebrang = rCp <= 860;
    for (const p of cp.penyeberang) {
      p.xl = p.x; p.yl = p.y;
      if (p.kesenggol) {
        p.x += p.vx; p.vx *= 0.91; p.jatuhT++;
      } else if (!p.selesai && bolehNyebrang) {
        if (merah) {
          p.x += p.arah * p.v;
          if ((p.arah > 0 && p.x >= 224) || (p.arah < 0 && p.x <= 16)) p.selesai = true;
        } else if (p.x > 16 && p.x < 224) {
          const tuju = p.arah > 0 ? 226 : 14;
          p.x += p.arah * p.v * 1.65;
          if ((p.arah > 0 && p.x >= tuju) || (p.arah < 0 && p.x <= tuju)) p.selesai = true;
        } else {
          p.selesai = true;
        }
      }
      p.y = ySimpang + p.dz;
      if (!p.kesenggol && p.x > 14 && p.x < 226 && s.screen === 'PLAYING' && !s.tiba) {
        const dy = 218 - p.y;
        for (const b of BADAN) {
          if (dy > b.a - 7 && dy < b.b + 7 && Math.abs(p.x - b.x) < b.w + 6) {
            p.kesenggol = true; p.jatuhT = 1; p.arahKena = Math.sign(p.x - b.x) || 1; p.vx = p.arahKena * 2.8;
            s.senggolan++; s.berturut++; tertibT = 0; s.benturan = 1;
            bunyi.nada(88, 0.16, 0, 0.14, 'triangle'); bunyi.nada(540, 0.14, 0.04, 0.06, 'sawtooth');
            if (cp.terobos || cp.warna !== 'hijau') {
              s.kec = 0; s.protes = 100; s.lampuMerah = null; s.terobosT = 0; input.sirine = false;
              s.celoteh = [{ k: p, teks: 'Aduh! Ketabrak pejabat nerobos lampu merah!', t: 220 }];
              pesan('Nabrak penyeberang! Pejabat ditangkap & dipenjara!'); s.teksT = 220;
              selesai('GAMEOVER', 'penjara');
              return;
            }
            s.kec *= 0.45;
            tambahProtes(26);
            s.celoteh = [...s.celoteh.slice(-1), { k: p, teks: satu(NABRAK_ORANG), t: 150 }];
            pesan('Nabrak pejalan kaki!'); s.teksT = 150;
            if (s.berturut === 2) { pesan('Sekali lagi, warga ngamuk!'); s.teksT = 130; } else if (s.berturut > 2 && !s.maaf) s.amuk = true;
            break;
          }
        }
      }
    }
    const sisiT = cp.jenis === 'pertigaan-kanan' ? 1 : -1, PI = Math.PI;
    for (let i = 0; i < cp.lintasSimpang.length; i++) {
      const q = cp.lintasSimpang[i];
      q.xl = q.x; q.yl = q.y;
      if (q.kesenggol) {
        q.v = Math.max(0, q.v - 8 * dt);
      } else if (cp.jenis !== 'perempatan') {
        q.v = merah ? Math.min(8.5, q.v + 3.2 * dt) : (q.p < -13.0 && q.p > -32 ? Math.max(0, q.v - 7.5 * dt) : Math.min(8.5, q.v + 3 * dt));
        if (q.p < -13.0 && q.p + q.v * dt >= -13.0 && !merah) q.v = 0;
        q.p += q.v * dt;
        if (q.p > 56) q.p = -68 - (i % 2) * 18;
        const belok = Math.max(0, Math.min(1, (q.p + 10) / 16)), rArc = 7.2;
        if (q.p < -10) { q.xm = sisiT * (-q.p); q.zm = -3.6; q.ry = sisiT * PI / 2; }
        else if (belok < 1) { const a = belok * (PI / 2); q.xm = sisiT * (3.6 + Math.cos(a) * rArc); q.zm = -3.6 - Math.sin(a) * rArc; q.ry = sisiT * (PI / 2) * (1 - belok); }
        else { const lanjut = q.p - 6; q.xm = sisiT * 3.6; q.zm = -10.8 - lanjut; q.ry = 0; }
      } else {
        const stop = -13.2, sebelumStop = q.p < stop && q.p > -34;
        if (!merah && sebelumStop) {
          const pj = PANJANG[q.jenis] / 20, sela = Math.max(0, stop - q.p - pj);
          const mau = Math.min(8.5, Math.sqrt(sela * 6));
          q.v = Math.max(0, q.v + Math.min(2.6 * dt, Math.max(-9 * dt, mau - q.v)));
        } else q.v = Math.min(9.0, q.v + 3.2 * dt);
        q.p += q.v * dt;
        if (q.p > 74) q.p = -74 - (i % 2) * 16;
        q.xm = q.p * q.arah; q.zm = q.zM; q.ry = -q.arah * (PI / 2);
      }
      q.x = 120 + q.xm * 15.5; q.y = ySimpang + q.zm * 10;
      cekTabrakLintas(q, !s.tiba);
    }
  }
  function urusLampu(kec) {
    if (s.terobosT > 0) s.terobosT--;
    for (const q of s.lemparMobil) {
      q.t++; q.y0 += kec;
      if (q.t >= q.dur && !q.sudah) {
        q.sudah = true;
        s.benturan = Math.max(s.benturan, 0.65);
        bunyi.kenaMobil();
        s.lecet = Math.max(s.lecet, Math.min(2, s.terobos));
        const noda = q.jenis === 'sandal' ? 'lumpur' : q.jenis;
        if (!s.nodaMobil.includes(noda)) s.nodaMobil = [...s.nodaMobil, noda];
      }
    }
    s.lemparMobil = s.lemparMobil.filter((q) => q.t <= q.dur + 20);
    for (const cp of s.lampuList) {
      const rCp = cp.gulir - s.gulir;
      if (rCp > -420 && rCp < 1400) urusIsiSimpang(cp, 218 - rCp, 1 / 60, rCp);
    }
    if (s.screen !== 'PLAYING') return;
    const lm = s.lampuMerah;
    if (lm) {
      if (lm.fase === 'tunggu') {
        if (input.sirine) { terobosLampu(); return; }
        if (lm.tunggu) {
          if (lm.kuning > 0) {
            if (--lm.kuning <= 0) {
              s.lampuMerah = null;
              if (lm.akhir) {
                s.akhirHijau = true; s.akhirPutus = true;
                s.tiba = 1;
              } else {
                const cp = s.lampuList[lm.idx]; if (cp) { cp.warna = 'hijau'; cp.selesai = true; }
              }
              s.lampuTunggu++; s.santun += 3; s.protes = Math.max(0, s.protes - 8);
              bunyi.lampuHijau(); pesan('Lampu hijau, lanjut jalan!'); s.teksT = 120;
              const sisiC = lm.akhir || lm.jenis === 'pertigaan-kanan' ? 120 : -120;
              s.celoteh = [...s.celoteh.slice(-1), { k: { x: s.x + sisiC, y: 120, jenis: 'orang' }, teks: PUJI_LAMPU[(lm.idx + s.lampuTunggu) % PUJI_LAMPU.length], t: 140, baik: true }];
            }
          } else if (--lm.sisa <= 0) {
            if (!lm.akhir) { const cp = s.lampuList[lm.idx]; if (cp) cp.warna = 'kuning'; }
            lm.kuning = 45; pesan('Sebentar lagi hijau...'); s.teksT = 70;
          }
        }
      } else if (lm.fase === 'terobos' && (lm.gulir - s.gulir) < (lm.akhir ? -40 : -220)) {
        if (!lm.akhir) { const cp = s.lampuList[lm.idx]; if (cp) cp.selesai = true; }
        s.lampuMerah = null;
      }
      return;
    }
    if (s.tiba || !s.lampuList.length) return;
    const cp = s.lampuList.find((c) => !c.selesai); if (!cp) return;
    const r = cp.gulir - s.gulir;
    if (r <= HENTI_LAMPU + 200 && r > -40 && !dicegat()) {
      s.lampuMerah = { idx: cp.idx, jenis: cp.jenis, fase: 'tunggu', tunggu: false, sisa: 420, kuning: 0, gulir: cp.gulir, hentiR: HENTI_LAMPU };
      input.sirine = false;
      pesan(cp.jenis === 'perempatan' ? 'Lampu merah! Perempatan di depan' : 'Lampu merah! Pertigaan di depan');
      s.teksT = 160;
    }
  }
  function lajuLampu() {
    const lm = s.lampuMerah; if (!lm || lm.fase !== 'tunggu') return 9;
    const r = Math.max(0, lm.gulir - s.gulir - (lm.hentiR ?? HENTI_LAMPU));
    let v = r <= 2 ? 0 : Math.min(3.2, Math.sqrt(0.02 * r), r * 0.05);
    // motor pengawal tetap berhenti di belakang NPC mobil/motor yang antre di depan jalurnya
    const ySimpang = 218 - (lm.gulir - s.gulir);
    for (const k of s.lalu) {
      if (k.cegat || k.y >= 218 || k.y < ySimpang + 40) continue;
      if (!HADANG.some((b) => b !== KAWAL && Math.abs(k.x - b.x) < jarakX(k, b) + 8)) continue;
      const selaPatwal = (218 - 88) - (k.y + PANJANG[k.jenis] / 2) - 18;
      v = Math.min(v, selaPatwal <= 2 ? 0 : Math.min(Math.sqrt(0.02 * selaPatwal), selaPatwal * 0.05));
    }
    return v;
  }

  // ===== Sampai di Balai Warga =====
  // s.gerbang = letak gerbang di jalan, satuannya sama dengan s.gulir.
  // Sebelum menyeberangi pertigaan menuju gerbang: berhenti di lampu merah, pilih motong jalan atau tunggu hijau.
  const HENTI = panggung?.henti ?? 190, HENTI_LAMPU_AKHIR = 360, MASUK = 300; let skala = 1; s.masuk = MASUK;
  function sisaJalan() { return s.gerbang === null ? 1e9 : s.gerbang - s.gulir; }
  function urusLintasAkhir(r, dt) {
    if (r > 2400 || r < -400) return;
    const lajur = panggung?.lajur; if (!lajur) return;
    if (!s.lintasAkhir.length) {
      s.lintasAkhir = lajur.map((l, n) => ({
        ...l,
        isi: (n ? ['mobil', 'motor', 'mobil'] : ['angkot', 'mobil', 'motor']).map((jenis, i) => ({
          id: n * 3 + i, jenis, pj: PANJANG[jenis] / 20 + 0.35, p: 70 - i * 62, v: 9,
          arah: l.arah, zM: l.z, xm: (70 - i * 62) * l.arah, zm: l.z, ry: -l.arah * (Math.PI / 2),
          x: 120, y: 218 - r + l.z * 10, xl: 120, yl: 218 - r + l.z * 10,
          oleng: 0, marah: 0, kesenggol: false,
        })),
      }));
    }
    const ySimpang = 218 - r, tutup = !!s.akhirHijau;
    for (const l of s.lintasAkhir) {
      const stop = l.henti * l.arah;
      if (l.isi[0].p > 122) { const q = l.isi.shift(); q.p = Math.min(-122, l.isi.at(-1).p - 16); q.kesenggol = false; l.isi.push(q); }
      l.isi.forEach((q, i) => {
        q.xl = q.x; q.yl = q.y;
        if (q.kesenggol) {
          q.v = Math.max(0, q.v - 8 * dt);
        } else {
          const muka = q.p + q.pj, d = l.isi[i - 1];
          let sela = d ? d.p - d.pj - 1.8 - muka : 1e3;
          if (tutup && muka < stop + 0.4) sela = Math.min(sela, stop - muka);
          const mau = Math.min(10, Math.sqrt(Math.max(0, 5 * sela)), Math.max(0, sela * 1.6));
          q.v = Math.max(0, q.v + Math.min(2.6 * dt, Math.max(-9 * dt, mau - q.v)));
        }
        q.p += q.v * dt;
        q.xm = q.p * l.arah; q.zm = l.z; q.ry = -l.arah * (Math.PI / 2);
        q.x = 120 + q.xm * 15.5; q.y = ySimpang + q.zm * 10;
        cekTabrakLintas(q, s.tiba > 0 && !s.akhirHijau);
      });
    }
  }
  function urusTiba() {
    const r = sisaJalan(); s.bukaL = s.buka;
    urusLintasAkhir(r, 1 / 60);
    if (s.screen !== 'PLAYING') return;
    if (s.tiba && s.kec < 0.06 && (s.tiba === 1 ? r - HENTI >= 3 : s.masukT++ > 90)) macet++;
    if (!s.akhirPutus) {
      if (!s.lampuMerah && r <= HENTI_LAMPU_AKHIR + 200 && r > -40 && !dicegat()) {
        s.lampuMerah = { idx: 2, jenis: 'pertigaan-balai', akhir: true, fase: 'tunggu', tunggu: false, sisa: 360, kuning: 0, gulir: s.gerbang, hentiR: HENTI_LAMPU_AKHIR };
        input.sirine = false;
        pesan('Lampu merah! Pertigaan Balai Warga di depan'); s.teksT = 160;
      }
      return;
    }
    if (!s.tiba) { s.tiba = 1; input.left = input.right = input.sirine = false; s.klakson = 0; pesan('Itu dia, Balai Warga!'); s.teksT = 130; }
    if (r < 420 && s.buka < 1) {
      if (!s.buka) { pesan('Gerbangnya dibuka dulu'); s.teksT = 150; bunyi.nada(210, 0.16, 0, 0.06, 'triangle'); for (let i = 0; i < 9; i++) bunyi.nada(64 + (i % 3) * 9, 0.3, 0.25 + i * 0.3, 0.05, 'triangle'); }
      s.buka = Math.min(1, s.buka + 1 / (s.akhirHijau ? 130 : 65)); if (s.buka === 1) bunyi.nada(98, 0.2, 0, 0.09, 'triangle');
    }
    if (s.tiba === 1 && r - HENTI < 3 && s.buka > 0.9) { s.tiba = 2; s.masukT = 0; pesan('Silakan masuk, Pak!'); s.teksT = 150; }
    if (s.tiba === 2 && r + MASUK < 0.8) selesai('SAMPAI');
  }
  function lajuTiba() {
    const r = Math.max(0, sisaJalan() + (s.tiba === 1 ? -HENTI : MASUK));
    const maxV = s.tiba === 1 ? 4 : !s.akhirHijau && sisaJalan() > 40 ? 3.2 : 1.9;
    return Math.min(maxV, Math.sqrt(0.015 * r), r * 0.04); // mengerem halus sampai pas di titik berhenti
  }
  // jalan dikembalikan seperti semula: gerbang, kendaraan, dan pengawal
  function ulangJalan(paksa) {
    s.lalu = s.lalu.filter((k) => !k.tambahan); s.padat = false; for (const k of s.lalu) k.v = k.v0 ?? k.v;
    if (paksa || s.tiba || s.lalu.some((k) => k.libur || k.parkir || k.belokAkhir)) { s.x = K1.x = KAWAL.x = pusat(1); P0.x = s.x - 26; P1.x = s.x + 26; isiLalu(); }
    s.gerbang = null; s.maaf = null; s.amuk = false; s.berturut = tertibT = 0; macet = 0; s.tiba = s.buka = s.bukaL = s.vx = 0; cegatLagi = cegatKe = 0; s.lampuMerah = null; s.lampuList = []; s.lemparMobil = []; s.akhirHijau = s.akhirPutus = false; s.lintasAkhir = []; s.alasanAkhir = ''; for (const k of s.lalu) { k.cegat = null; k.belok = k.marah = 0; k.parkir = null; k.belokAkhir = k.libur = false; }
  }

  // Waktu dicegat setirnya diam. Waktu ada yang mengejar di sisi jalan yang sempit, K 1 bergeser sedikit supaya dia bisa lewat.
  function arahSetir() { const k = MAAF && !s.tiba && s.lalu.find((l) => l.cegat?.sempit); return dicegat() || s.lampuMerah?.fase === 'tunggu' ? 0 : k ? -k.cegat.sisi * 1.3 : (input.right - input.left) * 2.6; }

  function langkah() {
    s.gl = s.gulir; s.xl = s.x; for (const k of s.lalu) { k.xl = k.x; k.yl = k.y; } for (const p of s.isi) p.yl = p.y; // posisi lama, untuk menghaluskan gambar
    s.tick++; if (s.teksT > 0) s.teksT--; if (s.klakson > 0) s.klakson--;
    const ngebut = ((input.sirine && s.energi > 0) || s.terobosT > 0) && s.screen === 'PLAYING';
    if (panggung) urusTiba();
    urusLampu(s.kec);
    let mauKec = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI' ? 0 : s.screen !== 'PLAYING' ? (panggung ? 2.4 : 1.4) : (panggung && ngebut ? 4.3 : 3.2) + (panggung ? Math.min(0.6, s.jarak / 5000) : 0), lekas = 0.04;
    if (panggung && s.screen === 'PLAYING') { // ada kendaraan di depan: ikut antre, jangan menabrak
      let batas = 9, penahan = null;
      for (const k of s.lalu) for (const b of macet > 200 ? [] : s.tiba === 2 ? [K1] : HADANG) { const sela = 218 - k.y - PANJANG[k.jenis] / 2 - b.b; if (sela > (b.baris ? -50 : -14) && sela < 200 && Math.abs(k.x - b.x) < jarakX(k, b) + 2) { const v = k.cegat ? k.cegat.v + (sela - CELAH) / 30 : (k.parkir?.v ?? laju(k)) + Math.max(-0.4, (sela - 14) / 36); if (v < batas) { batas = v; penahan = k; } } }
      const cegah = MAAF && penyegat(); // tidak bisa dihindari dengan belok
      if (s.maaf) batas = 0; else if (cegah) batas = Math.min(batas, cegah.cegat.v + (218 - cegah.y - PANJANG[cegah.jenis] / 2 - BARIS.b - CELAH) / 30);
      else if (MAAF) for (const k of s.lalu) if (k.cegat?.fase === 'susul' && k.cegat.t > 70) batas = Math.min(batas, k.cegat.t > 420 ? 0.7 : k.cegat.t > 240 ? 1.4 : 2.2); // ada yang mengejar: melambat
      if (batas < mauKec) { mauKec = Math.max(0, batas); if (mauKec < s.kec) lekas = 0.13; }
      const tahanL = infoLampuTahan();
      if (penahan?.cegat || s.tiba || s.lampuMerah?.fase === 'tunggu' || tahanL || cegah || s.maaf) batas = 9; // sedang dicegat / lampu merah: tidak ada gunanya sabar antre
      // sabar antre tanpa sirine: setelah sekitar 3 detik, yang di depan memberi jalan (kecuali saat lampu merah)
      if (!tahanL && penahan && batas < 2.6 && !input.sirine && (penahan.antre = (penahan.antre || 0) + 1) > (s.padat ? 90 : 180)) { penahan.antre = 0; penahan.minggir = s.tick + 260; penahan.memberi = true; if (s.teksT === 0) pesan('Dikasih jalan, makasih!'); }
      sabarT = batas < 2.4 ? sabarT + 1 : Math.max(0, sabarT - 2); if (sabarT > 150 && s.teksT === 0) { sabarT = -700; pesan('Sabar, cari celah dulu'); }
    }
    if (s.tiba && s.screen === 'PLAYING') s.kec += jepit(Math.min(mauKec, lajuTiba()) - s.kec, -0.09, 0.016);
    else if (s.lampuMerah?.fase === 'tunggu' && s.screen === 'PLAYING') {
      const targetV = Math.min(mauKec, lajuLampu());
      s.kec += jepit(targetV - s.kec, -0.24, 0.02);
      const sisaH = Math.max(0, s.lampuMerah.gulir - (s.lampuMerah.hentiR ?? HENTI_LAMPU) - s.gulir);
      if (s.kec > sisaH) s.kec = sisaH;
    }
    else s.kec += (mauKec - s.kec) * lekas;
    const kec = s.kec;
    s.gulir += kec; s.jarak += (kec / 8) * skala; s.jarak = Math.min(TUJUAN, s.jarak);
    // setirnya mulai dan berhenti halus; makin pelan jalannya, makin pelan juga geser ke sampingnya
    s.vx += ((s.tiba ? jepit((pusat(1) - s.x) * 0.035, -1.4, 1.4) : arahSetir()) * Math.min(1, kec / 1.2) - s.vx) * 0.32;
    s.x = jepit(s.x + s.vx, pusat(0) - 6, pusat(2) + 6);
    if (input.left !== input.right && !dicegat()) setirT = s.tick;
    if (panggung) gerakIring();
    urusMaaf(); urusDada(kec); urusPetir(kec); if (panggung && s.screen === 'PLAYING') urusHujan(); if (s.pacu > 0) s.pacu--;
    for (const c of s.celoteh) c.t--; s.celoteh = s.celoteh.filter((c) => c.t > 0 && c.k.y < 420);
    // sirine: pakai energi, bunyi tot tot
    if (((input.sirine && s.energi > 0) || s.terobosT > 0) && s.screen === 'PLAYING') {
      s.energi = Math.max(0, s.energi - (s.pacu ? 0.15 : 0.35));
      sirineBunyi = sirine.nyala();
      if (!sirineBunyi && s.tick % 20 === 0) bunyi.nada(s.tick % 40 === 0 ? 760 : 1000, 0.17, 0, 0.05, 'sawtooth');
      if (s.teksT === 0) pesan('Minggir, ada K 1!');
    } else { s.energi = Math.min(100, s.energi + (s.pacu ? 0.6 : 0.12)); if (sirineBunyi) { sirine.mati(); sirineBunyi = false; } }
    if (s.energi <= 0) input.sirine = false;
    if (s.screen === 'PLAYING') { if (!latar.sedang()) latar.nyala(); const tv = sirineBunyi ? 0.05 : 0.16; if (tv !== vLatar) { vLatar = tv; latar.atur(tv); } }
    if (MAAF) urusTertib(); urusNaskah(); urusWarga((input.sirine && s.energi > 0) || s.terobosT > 0);
    const sirineAktif = ((input.sirine && s.energi > 0) || s.terobosT > 0) && s.screen === 'PLAYING';
    if (panggung?.padat && s.screen === 'PLAYING') urusPadat();
    if (panggung) for (const k of s.lalu) {
      atur(k, kec, sirineAktif || (s.klakson > 0 && k.y > -80));
      if (k.y > (MAAF && k.cegat ? LEWAT * 2 : LEWAT)) munculLagi(k);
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
    for (const cp of s.lampuList) {
      const sy = 218 - (cp.gulir - s.gulir);
      if (sy < -50 || sy > H + 50) continue;
      ctx.fillStyle = '#4a526a'; ctx.fillRect(0, sy - 18, W, 36);
      ctx.fillStyle = '#f2f4fa'; ctx.fillRect(JALAN0, sy + 20, JALAN1 - JALAN0, 3);
      ctx.fillStyle = cp.warna === 'hijau' ? '#35e07a' : cp.warna === 'kuning' ? '#ffb020' : '#ff3a2c';
      ctx.beginPath(); ctx.arc(JALAN1 + 10, sy + 18, 5, 0, Math.PI * 2); ctx.fill();
    }
    for (const k of s.lalu.slice().sort((a, b) => a.y - b.y)) lukisKendaraan(k);
    for (const p of s.isi) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); [[3, -11], [-7, 2], [-1, 2], [-3, 11], [7, -2], [1, -2]].forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](p.x + a, p.y + b)); ctx.fill(); }
    // iring-iringan: patwal di depan, VIP, pengawal di belakang
    const yv = 218, goyang = Math.sin(s.tick * 0.05) * 0.5;
    patwal(s.x - 22, yv - 56 + goyang); patwal(s.x + 22, yv - 70 + goyang);
    mobilVip(s.x, yv);
    if (s.lecet > 0) { kotakR(s.x - 5, yv - 13, 8, 2, '#9aa4b4'); kotakR(s.x + 7, yv - 6, 3, 9, '#9aa4b4'); }
    if (s.nodaMobil.length) { s.nodaMobil.forEach((n, i) => kotakR(s.x + (i - 1) * 5, yv - 10 + i * 3, 5, 5, n === 'telur' ? '#ffe28a' : n === 'tomat' ? '#e0302f' : '#6e5034')); }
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
  function jadwalHujan() { s.hujan = false; hujanDari = 1300 + Math.random() * 1000; hujanSampai = hujanDari + 900 + Math.random() * 500; }
  function urusHujan() { const h = s.jarak > hujanDari && s.jarak < hujanSampai; if (h === !!s.hujan) return; s.hujan = h; if (h) suaraHujan.nyala(); else suaraHujan.mati(); pesan(h ? 'Waduh, hujan!' : 'Hujannya reda'); }

  let hudT = 0;
  function kabarHud(t) {
    if (!ui.hud || t - hudT < 80) return; hudT = t;
    const lm = s.lampuMerah?.fase === 'tunggu' ? s.lampuMerah : null;
    ui.hud({
      jarak: Math.floor(s.jarak), energi: s.energi, laju: Math.round(s.kec * 21.6),
      teks: s.teksT > 0 ? s.teks : '', sirine: (input.sirine && s.energi > 0) || s.terobosT > 0,
      pacu: s.pacu > 0, protes: s.protes, dada: s.dada > 0 && !s.noda,
      incar: !!s.asasin && !s.asasin.sudah && s.dada > 0, rawan: s.rawan,
      larang: s.larang > 0 || dicegat(), tiba: s.tiba,
      lampuMerah: lm ? { jenis: lm.jenis, akhir: !!lm.akhir, tunggu: lm.tunggu, detik: Math.max(1, Math.ceil(lm.sisa / 60)), kuning: lm.kuning > 0 } : null,
    });
  }
  let raf = 0, lalu = 0, sisaW = 0, terakhir = '';
  function kabari() { if (s.screen === terakhir) return; terakhir = s.screen; sirine.mati(); latar.mati(); if (s.screen === 'PLAYING' && s.hujan) suaraHujan.nyala(); else suaraHujan.mati(); sirineBunyi = false; input.left = input.right = input.sirine = false; ui.layar?.({ layar: s.screen, penjara: s.alasanAkhir === 'penjara', jarak: Math.floor(s.jarak), nilai: s.nilai, rekor: s.rekor, santun: s.santun, senggolan: s.senggolan, sirine: Math.round(s.sirineDetik), sapa: s.sapa, kena: s.kena, terobos: s.terobos, lampuTunggu: s.lampuTunggu }); }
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
    mulai() { bunyi.nada(880, 0.05); sirine.muat(); latar.muat(); jadwalHujan(); jadwalPadat(); ulangJalan(s.screen !== 'MENU'); skala = 1; if (panggung) { const ujung = s.gulir + TUJUAN * 8; s.gerbang = panggung.sambungan?.(ujung) ?? ujung; skala = (TUJUAN * 8) / (s.gerbang - s.gulir); } jadwalLampu(); s.energi = 100; s.jarak = 0; s.pacu = 0; s.protes = s.senggolan = s.santun = s.sirineDetik = 0; s.dada = s.rawan = s.sapa = s.kena = s.hindar = s.larang = 0; s.noda = ''; s.asasin = null; s.alasanAkhir = ''; sudahDada = asasinT = 0; peringatan = sabarT = 0; setirT = -999; salahT = s.tick; s.lalu.forEach((k) => { k.lolos = k.y > 200; k.kotor = k.diusir = k.memberi = k.dimaafi = false; k.antre = k.minggir = 0; k.parkir = null; k.belokAkhir = k.libur = false; }); s.isi = []; s.celoteh = []; protesLalu = ''; petirLagi = 260; s.screen = 'PLAYING'; pesan('Gas, K 1!'); kabari(); },
    jeda() { if (s.screen === 'PLAYING') s.screen = 'PAUSED'; else if (s.screen === 'PAUSED') { s.screen = 'PLAYING'; sirine.bangun(); latar.bangun(); suaraHujan.bangun(); } kabari(); },
    menu() { ulangJalan(false); s.hujan = false; s.celoteh = []; s.dada = 0; s.asasin = null; s.jarak = 0; s.lecet = 0; s.nodaMobil = []; s.alasanAkhir = ''; s.screen = 'MENU'; kabari(); },
    pilihLampu(opsi) {
      const lm = s.lampuMerah; if (s.screen !== 'PLAYING' || !lm || lm.fase !== 'tunggu') return;
      if (opsi === 'terobos') terobosLampu();
      else if (opsi === 'tunggu' && !lm.tunggu) { lm.tunggu = true; pesan('Sabar menunggu lampu hijau...'); s.teksT = 120; bunyi.nada(440, 0.08, 0, 0.04, 'triangle'); }
    },
    klakson() { if (s.screen !== 'PLAYING' || s.klakson > 0 || s.tiba) return; s.klakson = 40; tambahProtes(2.5); bunyi.nada(430, 0.11, 0, 0.07); bunyi.nada(430, 0.16, 0.15, 0.07); pesan('Tin tin!'); },
    dada() { if (s.screen !== 'PLAYING' || s.tiba || s.lampuMerah?.fase === 'tunggu') return; if (s.dada > 0) return s.noda ? undefined : nunduk(); if (s.larang > 0) return pesan('Sebentar, bersih-bersih dulu'); if (dicegat()) return pesan('Minta maaf dulu, baru dada'); mulaiDada(); },
    suara(v) { bunyi.aktif = v; sirine.aktif = v; latar.aktif = v; suaraHujan.aktif = v; if (!v) { sirine.mati(); latar.mati(); suaraHujan.mati(); } else if (s.screen === 'PLAYING' && s.hujan) suaraHujan.nyala(); },
    siapkanSuara() { sirine.muat(); },
    hancur() { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', pergi); window.removeEventListener('pagehide', pergi); bunyi.tutup(); sirine.tutup(); latar.tutup(); suaraHujan.tutup(); panggung?.hancur(); },
  };
}
