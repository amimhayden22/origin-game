// Adegan minta maaf di Simulator Pejabat: yang kesenggol membuka pintu lalu turun, pejabatnya keluar dari K 1 lalu minta maaf, dan pengawalnya ikut turun.
// Orang di trotoar mendekat untuk merekam dan berkomentar, ada juga pemotor yang menepi. Habis itu mereka semua lanjut jalan, tidak menghilang di tempat.
// Pengendara motor berlari ke K 1 dan menggedor pintunya dulu. Kalau K 1 sudah tiga kali menyenggol berturut-turut, warga di trotoar ikut turun tangan (amuk).
// Urutannya mengikuti s.maaf.t dari totot.js (60 tick per detik), jadi ikut berhenti waktu dijeda.
import * as THREE from 'three';
import { pemotor, pengawal as buatPengawal, warga as buatWarga } from '../simulator/aset/index.js';

// Dipakai juga oleh totot.js untuk ucapan, bunyi, dan kapan semuanya jalan lagi. Semuanya dalam tick sejak iring-iringan berhenti.
//   turun, naik = turun dari kendaraannya dan naik lagi (buka pintu, duduk, sampai pintunya tertutup); datang, pulang = waktu berjalannya ke K 1 dan kembali
//   kawal, kawalP = sama, untuk pengawal; jalan, balik = pejabat ke depan mobil dan kembali ke pintunya
//   salam = jabat tangan: melangkah mendekat, berjabat, lalu lepas lagi; massa = warga dari trotoar datang, reda = mereka berhenti menggedor, bubar = pulang
//   pintu = pintu K 1 mulai dibuka, masuk = pejabat mulai duduk lagi, tutup = pintunya ditutup
//   komentar = [waktu, penonton nomor berapa]: 0 sampai 4 pejalan kaki, 5 dan 6 pemotor yang menepi (PENONTON di bawah); usai = penonton mulai pergi
const AMUK = { turun: [0, 32], datang: [26, 190], gedor: [200, 470], jeda: 13, massa: [4, 196], kawal: [70, 220], sabar: 250, mundur: [466, 500], reda: 505, pintu: 482, bicara: 612, luluh: 730, salam: [740, 858], pulang: [866, 1030], naik: [1024, 1052], kawalP: [870, 1017], masuk: 872, tutup: 950, bubar: 880, usai: 884, lepas: 1054, selesai: 1066, komentar: [[530, 1], [668, 6], [800, 3]] };
const undur = (w, n) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, k === 'jeda' || k === 'massa' ? v : k === 'komentar' ? v.map(([t, q]) => [t + n, q]) : Array.isArray(v) ? v.map((x) => x + n) : v + n]));
export const WAKTU_MAAF = {
  mobil: { turun: [34, 124], datang: [114, 262], kawal: [118, 278], pintu: 104, jalan: [230, 374], bicara: 378, luluh: 474, salam: [484, 602], pulang: [608, 800], naik: [796, 884], kawalP: [623, 778], balik: [604, 742], masuk: 744, tutup: 822, usai: 620, lepas: 898, selesai: 922, komentar: [[150, 0], [268, 5], [398, 2], [632, 3]] },
  motor: { turun: [0, 32], datang: [26, 200], gedor: [212, 366], jeda: 17, kawal: [85, 245], sabar: 262, mundur: [358, 392], pintu: 372, bicara: 505, luluh: 600, salam: [610, 728], pulang: [734, 898], naik: [892, 920], kawalP: [738, 885], masuk: 740, tutup: 818, usai: 746, lepas: 922, selesai: 932, komentar: [[120, 0], [300, 5], [420, 2], [540, 3], [764, 4]] },
  amuk: AMUK, amukMobil: { ...undur(AMUK, 88), turun: [34, 124], datang: [114, 284], naik: [1114, 1202], lepas: 1216, selesai: 1240 }, // yang turun dari mobil butuh waktu lebih lama daripada yang turun dari motor
};
// Penonton di trotoar. gaya: 'rekam' dan 'tinggi' memegang HP, 'sinis' menggeleng dan menunjuk. tempat = pilihan pertama di aspal, tepi = letaknya (z) kalau di trotoar saja
const PENONTON = [
  { nomor: 41, gaya: 'rekam', sisi: -1, mulai: 6, tempat: [[-2.75, -3.9], [-2.9, -2.6]], tepi: -3.1 }, { nomor: 46, gaya: 'tinggi', sisi: -1, mulai: 34, tempat: [[-3, -5.3]], tepi: -4.7 },
  { nomor: 50, gaya: 'sinis', sisi: -1, mulai: 20, tempat: [[-3.15, -2.3]], tepi: -1.9 }, { nomor: 57, gaya: 'sinis', sisi: 1, mulai: 12, tempat: [[3.9, -6.3]], tepi: -7.6 }, { nomor: 63, gaya: 'rekam', sisi: 1, mulai: 30, tempat: [[4.4, -7.6]], tepi: -9.2 },
];
const MENEPI = [{ gaya: 'rekam', x: 0.82, z: -7.7, mulai: 10 }, { gaya: 'sinis', x: 0.95, z: -4.9, mulai: 44 }]; // pemotor, yang pertama datang berhenti paling depan dan pergi duluan; x = jarak dari tepi lajur ke bahu jalan
const KELUAR = 1.25, MASUK = 1.85; // tempo turun dan naik mobil dibanding akhir permainan, supaya tidak menunggu lama

export function buatMaaf(alat, { adegan, pejabat, bukaPintu, bukaSopir, rakit, model, pos, pakai }) {
  const { PI, beriBayang, pijarTex, pijar, UKURAN: { JALAN, BAHU } } = alat, { susul, lentur, hadap, melangkah, mulus, lembut, ayunkan, pegas, poseTurun, tekukKaki, tekukP, KAKI, tapak } = pakai, { max, min, sin, abs, hypot, atan2 } = Math;
  const antara = (a, b, t) => a + (b - a) * t, V = (x, z) => new THREE.Vector3(x, 0, z), kurva = (...titik) => new THREE.CatmullRomCurve3(titik.map(([x, z]) => V(x, z)), false, 'centripetal');
  const g = new THREE.Group(); g.visible = false; adegan.add(g); // titik nolnya di tengah K 1
  const aktor = (P) => { if (P !== pejabat) { P.g.visible = false; g.add(P.g); } beriBayang(P.g); return { P, f: 0, x: 0, z: 0, laju: 0, ada: false }; };
  const sopir = aktor(buatWarga(alat, { nomor: 25 })), bapak = aktor(pejabat), kawal = [0, 1].map((nomor) => aktor(buatPengawal(alat, { nomor }))), massa = [0, 1, 2, 3].map((n) => aktor(buatWarga(alat, { nomor: 31 + n * 3 }))), tonton = PENONTON.map(({ nomor, gaya }) => Object.assign(aktor(buatWarga(alat, { nomor, siku: true })), { gaya })), semua = [sopir, bapak, ...kawal];
  const ojek = MENEPI.map(({ gaya }) => { const m = rakit('motor'); m.visible = false; const o = Object.assign(aktor(pemotor(alat, { ...m.userData.ciri, siku: true })), { gaya, m, v: 0, zm: 0, maju: false }); return o; }), ramai = [...massa, ...tonton, ...ojek];
  for (const o of ramai) if (o.gaya && o.gaya !== 'sinis') pegangHp(o);
  const bayangan = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: pijarTex, color: '#05070f', transparent: true, opacity: 0.5, depthWrite: false }), 4 + ramai.length); bayangan.frustumCulled = false; g.add(bayangan);
  const T = new THREE.Vector3(), A = new THREE.Vector3(), O = new THREE.Object3D(), pintu = pegas(), goyang = pegas(), daun = pegas(); let kini = null, lakon = null, korban = null, motorM = null, rumah = null, tandaM = null;

  // Berjalan di sepanjang garis: mulai dan berhenti halus, kaki dan lengannya mengikuti jarak yang benar-benar ditempuh
  const tempuh = (t, [a, b]) => { const r = 0.2, x = min(1, max(0, (t - a) / (b - a))); return x < r ? (x * x) / (2 * r * (1 - r)) : x < 1 - r ? (x - r / 2) / (1 - r) : 1 - (1 - x) ** 2 / (2 * r * (1 - r)); };
  function jalan(o, garis, q, dt, laju, lurus) { // laju dan lurus cuma dipakai lanjut(): jalannya ikut bergeser, jadi kecepatannya tidak bisa diukur dari pindahnya
    const { P } = o; garis.getPointAt(q, T); garis.getTangentAt(min(0.999, max(0.001, q)), A); if (lurus) { T.set(lurus.x, 0, lurus.z); A.set(0, 0, -1); } if (!o.ada) { o.ada = true; o.x = T.x; o.z = T.z; o.laju = 0; P.g.rotation.y = atan2(-A.x, -A.z); }
    const d = laju !== undefined ? laju * dt : hypot(T.x - o.x, T.z - o.z), v = d / dt; o.x = T.x; o.z = T.z; susul(o, 'laju', v, 12, dt); const lari = mulus((o.laju - 2.6) / 1.6), besar = min(1, o.laju / 1.5) * antara(0.52, 0.8, lari); o.f += (d * PI) / antara(0.68, 1.02, lari);
    P.g.position.set(o.x, abs(Math.cos(o.f)) * antara(0.028, 0.06, lari) * min(1, o.laju), o.z); P.kaki.forEach((k, i) => melangkah(k, P.lutut[i], o.f + i * PI, besar));
    if (v > 0.25) hadap(P.g, atan2(-A.x, -A.z), 7, dt); return min(1, o.laju / 0.8);
  }
  const lengan = (o, kiri, kanan, dt, cepat = 7) => { lentur(o.P.tangan[0].rotation, kiri[0], kiri[1] ?? 0, kiri[2] ?? 0, cepat, dt); lentur(o.P.tangan[1].rotation, kanan[0], kanan[1] ?? 0, kanan[2] ?? 0, cepat, dt); };
  const siku = (o, kiri, kanan, dt, cepat = 8) => { if (!o.P.siku) return; lentur(o.P.siku[0].rotation, kiri[0], kiri[1] ?? 0, kiri[2] ?? 0, cepat, dt); lentur(o.P.siku[1].rotation, kanan[0], kanan[1] ?? 0, kanan[2] ?? 0, cepat, dt); };
  const ayun = (o, dt) => { const l = sin(o.f) * min(1, o.laju / 1.5) * antara(0.42, 0.8, mulus((o.laju - 2.6) / 1.6)), tekuk = 0.5 * mulus((o.laju - 2.6) / 1.6); lengan(o, [tekuk - l], [tekuk + l], dt, 14); siku(o, [0.22 + max(0, l) * 0.25], [0.22 + max(0, -l) * 0.25], dt, 14); lentur(o.P.badan.rotation, -0.05 - 0.16 * mulus((o.laju - 2.6) / 1.6), l * 0.1, 0, 9, dt); };
  const lihat = (o, x, z, dt, cepat = 5) => hadap(o.P.g, atan2(-(x - o.x), -(z - o.z)), cepat, dt);
  const keluar = (o, q) => { const dalam = 1 - mulus(q / 0.14); o.P.g.position.y -= 0.6 * dalam; if (dalam > 0) o.P.badan.rotation.x = min(o.P.badan.rotation.x, -0.5 * dalam); }; // muncul dari dalam mobilnya
  // Turun dari mobil: duduk di jok -> memutar badan ke pintu -> menapak (truk: ke pijakan dulu) -> berdiri -> melangkah keluar. v = 0 duduk, 1 berdiri di luar. Naiknya dibalik.
  function dudukBerdiri(o, v, dt, naik) {
    const { P } = o, { kursi: [kx, ky, kz], injak, lantai, lebar } = lakon.pintu, putar = lembut((v - 0.1) / 0.32), geser = lembut((v - 0.2) / 0.34), bangun = lembut((v - 0.42) / 0.34), langkah = lembut((v - 0.68) / 0.32);
    const tegak = antara(injak, 0, injak ? mulus((langkah - 0.15) / 0.75) : 1), tinggi = antara(ky, tegak + KAKI, bangun), alas = antara(lantai, tegak, geser), kaki = 0.4 * (1 - bangun); tekukKaki(kaki, max(0.2, tinggi - alas));
    const a = antara(antara(kx, lebar / 2 - 0.1, geser), lebar / 2 + (injak ? 0.22 : 0.3), bangun), [x, z] = lakon.di(antara(a, lebar / 2 + 0.55, langkah), -kz - 0.02); o.x = x; o.z = z; P.g.position.set(x, tinggi - KAKI, z);
    const ayun = sin(PI * langkah) * 0.34, arah = lakon.y - (PI / 2) * putar; P.kaki.forEach((k, i) => { k.rotation.set(antara(1.42, tekukP.paha, geser) + (i ? 1 : -0.7) * ayun, 0, 0); P.lutut[i].rotation.x = antara(-1.35, tekukP.lutut, geser) - ayun * (i ? 1.1 : 0.2); });
    if (!o.ada) { o.ada = true; P.g.rotation.y = arah; } hadap(P.g, arah, naik && v > 0.7 ? 8 : 13, dt); const tunduk = -0.16 * (1 - geser) - 0.62 * sin(PI * min(1, max(0, (v - 0.16) / 0.66))); // menunduk supaya kepalanya tidak kena atap
    susul(P.badan.rotation, 'x', tunduk, 14, dt); susul(P.badan.rotation, 'y', 0, 9, dt); const pegang = 1 - bangun; lengan(o, [antara(0.12, 1.05, pegang), 0, 0.08], [antara(0.12, antara(1.1, 1.5, geser), pegang), 0, antara(-0.06, 0.5 * geser, pegang)], dt, 10); // tangan kanannya mendorong pintu, lalu berpegangan
  }
  // Jabat tangan. Lengannya kaku, jadi badannya yang melangkah mendekat sampai kedua telapak bertemu di satu titik, lalu tangannya berayun bersama.
  const RAIH = new THREE.Vector3(0, -0.53, -0.037), ARAH = RAIH.clone().normalize(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), B = new THREE.Vector3(), TANGAN = new THREE.Vector3();
  function salaman(o, t, w, dt) {
    const { P } = o, [a, z] = w.salam, b = mulus((t - a) / 34) * (1 - mulus((t - z + 26) / 26)), r = P.tangan[1], ry = P.g.rotation.y, hx = -sin(ry), hz = -Math.cos(ry); // h = arah hadapnya
    lengan(o, [0.06, 0, -0.05], [0.9, 0, -0.1], dt); lentur(P.badan.rotation, -0.17 * b - 0.03, 0, 0, 7, dt); P.kaki.forEach((k, i) => melangkah(k, P.lutut[i], b * PI + i * PI, 0.3 * sin(PI * b)));
    TANGAN.set(lakon.temu[0] - hz * 0.02 + hx * 0.012, 1.07 + sin(max(0, t - a - 40) * 0.17) * 0.034 * b, lakon.temu[1] + hx * 0.02 + hz * 0.012); // telapaknya sedikit di sisi kanannya sendiri, supaya saling menempel
    P.g.position.set(o.x, 0, o.z); P.g.updateMatrix(); P.badan.updateMatrix(); B.copy(r.position).applyMatrix4(P.badan.matrix).applyMatrix4(P.g.matrix); A.copy(TANGAN).sub(B);
    const maju = A.x * hx + A.z * hz, samping2 = A.lengthSq() - maju * maju, dekat = maju - Math.sqrt(max(0.01, (RAIH.length() * P.g.scale.y) ** 2 - samping2)); // sejauh apa harus maju supaya tangannya pas sampai
    P.g.position.set(o.x + hx * dekat * b, 0, o.z + hz * dekat * b); P.g.updateMatrix(); A.copy(TANGAN).applyMatrix4(M4.multiplyMatrices(P.g.matrix, P.badan.matrix).invert()).sub(r.position).normalize(); r.quaternion.slerp(Q.setFromUnitVectors(ARAH, A), b);
  }

  const dariMotor = (u) => (u.turunan ??= aktor(pemotor(alat, u.ciri))); // dibuat sekali untuk tiap motor

  // Warga yang ikut menggedor: dua di kiri, satu di kap depan, satu di pintu depan kanan. Yang jalannya tertutup kendaraan lain tidak jadi datang.
  // Mereka datang menyusuri trotoar dari belakang kamera, menyeberang di z = dari[1], dan pulangnya lanjut jalan kaki di trotoar.
  // rendah = sudut pukulannya, makin kecil makin ke bawah (kap mesin lebih rendah daripada kaca)
  const TITIK = [{ x: -1.6, z: 0.6, dari: [-1, 1.4], lihat: [-0.5, 0.5], rendah: 1.5 }, { x: -1.6, z: -1.05, dari: [-1, -1.5], lihat: [-0.5, -1], rendah: 1.5 }, { x: -0.3, z: -3.12, dari: [-1, -4.3], lihat: [-0.2, -2], rendah: 0.92 }, { x: 1.62, z: -1.6, dari: [1, -2.5], lihat: [0.5, -1.5], rendah: 1.5 }];
  const tanah = (x) => 0.16 * mulus((abs(x + g.position.x) - BAHU + 0.3) / 0.3), BELAKANG = 5.8; // naik ke trotoar
  const jalur = (sisi, n) => sisi * (BAHU + 1 + (n % 3) * 0.42) - pos.v; // tempat berjalan di trotoar, supaya tidak beriringan di satu garis
  const tersumbat = (x0, x1, z0, z1) => kini.s.lalu.some((l) => { const q = model.get(l); if (!q?.visible) return false; const p = q.userData.pj ?? 2.3, x = q.position.x - pos.v, z = q.position.z; return x > min(x0, x1) - 1.25 && x < max(x0, x1) + 1.25 && z + p > min(z0, z1) - 0.45 && z - p < max(z0, z1) + 0.45; });
  const asal = (o, x, z) => (o.P.g.visible ? [o.x, o.z] : [x, z]); // yang masih kelihatan dari adegan sebelumnya mulai dari tempatnya sekarang
  const pergi = (x, z, sisi, n) => { const t = jalur(sisi, n); return kurva([x, z], [antara(x, t, 0.45), z - 0.5], [t - sisi * 0.3, z - 1.5], [t, z - 3.2]); };
  function datangkan() {
    return TITIK.map(({ x, z, dari: [sisi, zD], lihat, rendah }, n) => {
      const t = jalur(sisi, n), dekat = sisi * max(2.5, abs(x) + 0.7); if (tersumbat(dekat, t, zD, z)) return null;
      return { datang: kurva(asal(massa[n], t, BELAKANG + n * 0.5), [t, zD + 1.3], [antara(t, dekat, 0.35), zD + 0.1], [dekat, antara(zD, z, 0.4)], [x, z]), pulang: pergi(x, z, sisi, n), lihat, rendah, mulai: [0, 30, 14, 0][n] };
    });
  }
  // Penonton berdiri di aspal dekat kejadian kalau tempatnya kosong, kalau tidak di tepi trotoar. Yang jauh di seberang tidak usah menyeberang.
  function kumpulkan() {
    const terpakai = []; return tonton.map((o, n) => {
      const T = PENONTON[n], calon = [...T.tempat.map(([x, z]) => [x, z]), ...[0, -1.5, -3].map((d) => [T.sisi * (BAHU + 0.42) - pos.v, T.tepi + d])];
      for (const [x, z] of calon) {
        const t = jalur(T.sisi, n + 1), tepi = abs(x + pos.v) > BAHU; if (!tepi && (abs(t - x) > 7 || (T.sisi > 0 ? x + pos.v > BAHU - 0.5 : x + pos.v < 0.5 - BAHU) || tersumbat(x, t, z, z))) continue;
        if (terpakai.some(([a, b]) => hypot(a - x, b - z) < 0.8)) continue; terpakai.push([x, z]);
        const datang = kurva(asal(o, t, BELAKANG + 0.4 + n * 0.45), [t, z + 1.7], [antara(t, x, 0.4), z + 0.5], [x, z]), mulai = T.mulai; return { datang, pulang: pergi(x, z, T.sisi, n + 1), waktu: [mulai, mulai + (datang.getLength() / 2.9) * 60] };
      }
      return null;
    });
  }
  // Lanjut jalan kaki di trotoar: pelan-pelan dipercepat, lurus terus waktu garisnya habis, sampai tertinggal jauh di belakang kamera
  function lanjut(o, garis, dt) {
    if (!o.lanjut) o.lanjut = { garis, s: 0, v: 0, p: garis.getLength() }; const L = o.lanjut, { P } = o; susul(L, 'v', o.cepat ?? 1.45, 2.4, dt); L.s += L.v * dt;
    const lurus = L.s - L.p; jalan(o, L.garis, min(1, L.s / L.p), dt, L.v, lurus > 0 ? { x: L.garis.points.at(-1).x, z: L.garis.points.at(-1).z - lurus } : null); P.g.position.y += tanah(o.x); ayun(o, dt);
  }

  // Garis jalan dihitung sekali waktu adegannya mulai, dari letak kendaraan yang mencegat
  function siapkan(k, jenis) {
    const w = WAKTU_MAAF[jenis], m = model.get(k), y = m.rotation.y, mx = m.position.x - pos.v, mz = m.position.z, kx = pos.k - pos.v, maju = [-sin(y), -Math.cos(y)], sisi = y < 0 ? 1 : -1, samping = [Math.cos(y) * sisi, -sin(y) * sisi], di = (a, b) => [mx + samping[0] * a + maju[0] * b, mz + samping[1] * a + maju[1] * b];
    const balik = (garis) => kurva(...garis.points.map((p) => [p.x, p.z]).reverse()), L = { k, m, jenis, y, di, motor: k.jenis === 'motor', gedor: !!w.gedor, tonton: kumpulkan() }, truk = k.jenis === 'truk';
    tandaM = m; rumah = m.userData.tanda?.position.clone() ?? null;
    // Dari mobil, sopirnya selalu turun lewat pintu kanan. Kalau pintunya membelakangi K 1, dia memutar lewat buntut mobilnya dulu.
    const pj = m.userData.pj ?? 2.3, memutar = y > -0.12; if (!L.motor) { L.pintu = m.userData.pintu; const { lebar, kursi: [, , kz] } = L.pintu, r = lebar / 2; L.di = (a, b) => [mx + Math.cos(y) * a + maju[0] * b, mz - sin(y) * a + maju[1] * b]; L.tepi = L.di(r + 0.55, -kz - 0.02); L.keluar = memutar ? [L.tepi, L.di(r + 0.8, -kz - 1.2), L.di(r + 0.72, -pj - 0.35)] : [L.tepi, L.di(r + 1.15, -kz - 0.35)]; }
    if (w.gedor) { // menunggang -> berdiri di samping motornya -> lewat di antara motor patwal -> pintu belakang kanan K 1
      const u = m.userData; if (L.motor && u.pengendara) { korban = dariMotor(u); motorM = m; } else korban = sopir;
      L.jok = di(0, -0.27); if (L.motor) L.tepi = di(0.62, -0.2); const awal = L.motor ? [L.tepi, [antara(L.tepi[0], 0.1, 0.7), -10.1]] : L.keluar; L.datang = kurva(...awal, [0.15, -7.4], [0.75, -4.6], [2.05, -2.7], [2.2, -0.9], [1.66, 0.4]); L.mundur = kurva([1.66, 0.4], [2.2, 0.62], [2.54, 0.96]); // ke belakang ujung pintu, supaya pintunya tidak di antara mereka
      L.pulang = kurva([2.54, 0.96], [2.3, -0.2], [2.2, -1.7], [1.7, -3.7], [0.35, -5.6], [0.1, -7.9], ...(L.motor ? [[antara(L.tepi[0], 0.1, 0.6), -10.3], L.tepi] : [...L.keluar].reverse())); L.orang = [2.54, 0.96]; L.bapak = tapak;
      L.kawal = [kurva([kx + 0.45, 6.05], [kx + 1.35, 6], [2.75, 3.9], [3.4, 1.6], [3.4, 0.2], [2.98, -0.5]), kurva([kx - 0.45, 6.05], [kx - 1.35, 5.9], [kx - 1.3, 3.9], [-0.9, 3.3], [0.7, 3.1])]; // di belakang bagasi, supaya tidak menutupi jabat tangannya
      if (w.massa) L.massa = datangkan();
    } else {
      korban = sopir;
      L.datang = kurva(...L.keluar, [0.1, -7.2], [0.5, -5.5], [1.55, -4.35]); L.pulang = balik(L.datang); L.orang = [1.55, -4.35]; L.bapak = [0.5, -3.65]; // berhadapan melintang jalan, jadi dari kamera keduanya kelihatan dari samping
      L.jalan = kurva(tapak, [1.82, 0.98], [2.16, 0.5], [2.12, -0.7], [1.85, -2.3], [1.3, -3.3], [0.5, -3.65]); L.balik = balik(L.jalan); // memutar lewat luar daun pintu
      L.kawal = [kurva([kx + 0.45, 6.05], [kx + 1.35, 6], [2.3, 3.6], [2.6, 0.4], [2.7, -2.6], [2.62, -5.15]), kurva([kx - 0.45, 6.05], [kx - 1.35, 5.9], [-1.75, 3.2], [-1.72, -1], [-0.72, -3.7])];
    }
    L.temu = [(L.orang[0] + L.bapak[0]) / 2, (L.orang[1] + L.bapak[1]) / 2]; L.kawalP = L.kawal.map(balik); if (!w.gedor) L.kawalP[0] = kurva([2.62, -5.15], [2.75, -3], [2.9, -0.6], [2.75, 1.2], [1.95, 3.7], [kx + 1.35, 6], [kx + 0.45, 6.05]); return L;
  }

  // Pejabat: duduk -> berdiri di samping pintu -> (ke depan mobil) -> minta maaf -> salaman -> kembali masuk
  function gerakBapak(t, w, dt) {
    const o = bapak, { P } = o, naik = t >= w.masuk, u = naik ? 2.7 - ((t - w.masuk) / 60) * MASUK : ((t - w.pintu) / 60) * KELUAR, buka = t < w.pintu ? 0 : u < 0.2 && !naik ? 0.07 : t < w.tutup ? 1 : 0;
    ayunkan(pintu, buka, buka ? 5.4 : 5, buka ? 0.86 : 1, dt); bukaPintu(pintu.x < 0.004 && !buka ? 0 : min(1.04, max(0, pintu.x)));
    P.g.visible = t >= w.pintu && u > 0.3; if (!P.g.visible) { o.ada = false; P.g.rotation.y = 0; P.tangan.forEach((q) => q.rotation.set(0.5, 0, 0)); P.badan.rotation.set(-0.62, 0, 0); return; }
    if (u < 2.7 && (naik || !lakon.jalan || t < w.jalan[0])) { // turun atau naik lewat pintunya
      const q = poseTurun(u); P.g.position.set(q.x, q.y, q.z); P.kaki.forEach((k, i) => { k.rotation.x = q.paha; P.lutut[i].rotation.x = q.lutut; }); if (naik) hadap(P.g, q.putar, 9, dt); else P.g.rotation.y = q.putar;
      if (naik) susul(P.badan.rotation, 'x', q.bungkuk, 12, dt); else P.badan.rotation.x = q.bungkuk; susul(P.badan.rotation, 'y', 0, 9, dt); const rapi = !naik && q.bangun > 0.8 ? 1 : 0; lengan(o, [rapi ? 0.75 : antara(0.55, 0.1, q.bangun), 0, rapi * 0.4], [rapi ? 0.75 : antara(0.85, 0.1, q.bangun), 0, -rapi * 0.4], dt, 9); o.x = q.x; o.z = q.z; o.ada = true; o.laju = 0; return;
    }
    let bergerak = 0; if (lakon.jalan && t < w.jalan[1] + 12) bergerak = jalan(o, lakon.jalan, tempuh(t, w.jalan), dt); else if (lakon.balik && t >= w.balik[0]) bergerak = jalan(o, lakon.balik, tempuh(t, w.balik), dt);
    else { susul(o, 'laju', 0, 9, dt); P.g.position.set(o.x, 0, o.z); P.kaki.forEach((k, i) => melangkah(k, P.lutut[i], 0, 0)); }
    if (bergerak > 0.35) return ayun(o, dt);
    lihat(o, ...lakon.orang, dt, 6);
    if (t >= w.salam[0] && t < w.salam[1]) salaman(o, t, w, dt);
    else if (t >= w.bicara - 6 && t < w.salam[0]) { lengan(o, [1.38, 0, 0.42], [1.38, 0, -0.42], dt); lentur(P.badan.rotation, -0.2 - 0.26 * mulus((t - w.bicara - 8) / 26) * (1 - mulus((t - w.luluh + 26) / 20)), 0, 0, 7, dt); } // kedua tangan dirapatkan, lalu membungkuk
    else { lengan(o, [0.5, 0, 0.32], [0.5, 0, -0.32], dt); lentur(P.badan.rotation, -0.04, 0, 0, 6, dt); }
  }

  const ngomel = (o, dt) => { const w = kini.wk, tunjuk = max(0, sin(w * 1.7)) ** 0.5; lentur(o.P.badan.rotation, -0.12 - 0.07 * sin(w * 6), 0, 0, 8, dt); lengan(o, [0.35, 0, -0.62], [antara(2.2, 1.45, tunjuk) + sin(w * 10) * 0.2, 0, 0.1], dt, 8); }; // menunjuk-nunjuk sambil berkacak pinggang
  const diam = (o) => o.P.kaki.forEach((k, i) => melangkah(k, o.P.lutut[i], 0, 0));

  // Kepalan bergantian menghantam mobilnya; tubuhnya ikut condong tiap pukulan, dan K 1 ikut terdorong
  function hantam(o, ph, rendah, kena, dorong) {
    const { P } = o; P.tangan.forEach((r, i) => { const x = (((ph + i + 200) % 2) + 2) % 2, h = x < 0.28 ? 1 - x / 0.28 : x > 1.55 ? ((x - 1.55) / 0.45) ** 2 : 0; r.rotation.set(antara(2.25, rendah, h), 0, (i ? -1 : 1) * 0.12); });
    P.badan.rotation.x = -0.08 - 0.1 * abs(Math.cos(ph * PI)) - (1.5 - rendah) * 0.35; const n = Math.floor(ph); if (n !== o.pukulan && kena) { o.pukulan = n; if (!kini.tenang) goyang.v += dorong; }
  }
  const ancam = (o, n, dt) => { const wk = kini.wk + n * 1.7; lengan(o, [0.3, 0, -0.6], [2.55 + sin(wk * 11) * 0.28, 0, -0.1], dt, 9); lentur(o.P.badan.rotation, -0.14 - 0.05 * sin(wk * 5.5), sin(wk * 2.2) * 0.12, 0, 8, dt); }; // mengacungkan kepalan
  const tepuk = (o, n, dt) => { const r = sin(kini.wk * 15 + n * 2) * 0.13; lengan(o, [1.5, 0, 0.42 + r], [1.5, 0, -0.42 - r], dt, 16); lentur(o.P.badan.rotation, 0, 0, 0, 6, dt); };

  function gerakMassa(t, w, dt) {
    massa.forEach((o, n) => {
      const { P } = o, L = lakon.massa?.[n], mulai = L && w.massa[0] + L.mulai; if (!L) { if (o.lanjut) lanjut(o, null, dt); return; }
      if (t >= w.bubar + n * 11) return lanjut(o, L.pulang, dt); if (t <= mulai) return; P.g.visible = true; o.lanjut = null; const q = tempuh(t, [mulai, w.massa[1] + L.mulai]);
      const gerak = jalan(o, L.datang, q, dt); P.g.position.y += tanah(o.x); if (gerak > 0.35) return ayun(o, dt);
      diam(o); const giliran = (t + n * 47) % 150; // menggedor, lalu mengacungkan kepalan, bergantian
      if (t < w.reda + n * 9) { lihat(o, ...L.lihat, dt, 9); if (giliran < 96) hantam(o, giliran / w.jeda, L.rendah, q >= 1, (n < 2 ? -1 : 1) * 0.2); else ancam(o, n, dt); return; }
      lihat(o, ...(L.lihat[1] > -1.9 && o.x < 0 ? [1.6, 0.8] : lakon.bapak), dt, 5);
      if (t < w.bicara) ancam(o, n, dt); else if (t < w.luluh + 6) { lengan(o, [0.35, 0, -0.62], [0.35, 0, 0.62], dt); lentur(P.badan.rotation, 0, 0, 0, 6, dt); } else if (t < w.salam[1]) tepuk(o, n, dt); else { lengan(o, [0.08], [0.08], dt); lentur(P.badan.rotation, 0, 0, 0, 6, dt); }
    });
  }

  // ===== penonton: merekam, berkomentar, lalu lanjut jalan =====
  function pegangHp(o) {
    const { hp: G, bahan: W } = alat.sekali('hpPenonton', () => ({ hp: { badan: new THREE.BoxGeometry(0.068, 0.136, 0.011), kamera: new THREE.BoxGeometry(0.024, 0.034, 0.005), layar: new THREE.PlaneGeometry(0.058, 0.118) }, bahan: { badan: alat.std('#181c26', 0.35, 0.5), layar: new THREE.MeshBasicMaterial({ color: '#bfe6ff' }) } }));
    const q = new THREE.Group(), M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); q.add(m); }; M(G.badan, W.badan, 0, 0, 0); M(G.kamera, W.badan, -0.018, 0.036, -0.007); M(G.layar, W.layar, 0, 0, 0.0065);
    q.position.set(0, 1.32, -0.36); q.visible = false; o.hp = q; o.P.badan.add(q); o.sorot = pijar('#eef5ff', 0.45, 0, true); o.sorot.position.set(-0.018, 0.036, -0.05); q.add(o.sorot);
  }
  const P_HP = new THREE.Vector3(), M_HP = new THREE.Matrix4();
  // Merekam: 'rekam' siku menekuk wajar memegang layar melintang di depan dada, 'tinggi' satu tangan diacungkan agak menekuk
  function merekam(o, n, dt, naik, putar = 0) {
    const wk = kini.wk + n * 2.3, mantap = sin(wk * 1.3) * 0.025, tinggi = o.gaya === 'tinggi';
    if (tinggi) {
      lengan(o, [0.24 * naik, 0, -0.1 * naik], [1.42 * naik + mantap, 0, -0.14 * naik], dt, 8);
      siku(o, [0.42 * naik, 0, 0.14 * naik], [0.78 * naik, 0, -0.06 * naik], dt, 8);
    } else {
      lengan(o, [0.64 * naik + mantap, 0, -0.1 * naik], [0.64 * naik + mantap, 0, 0.1 * naik], dt, 8);
      siku(o, [1.42 * naik, 0.12 * naik, 0.54 * naik], [1.42 * naik, -0.12 * naik, -0.54 * naik], dt, 8);
    }
    lentur(o.P.badan.rotation, (tinggi ? 0.02 : -0.03) * naik, putar + sin(wk * 0.7) * 0.05 * naik, 0, 6, dt);
    o.hp.visible = naik > 0.12;
    if (o.hp.visible) {
      const t1 = o.P.tangan[1], s1 = o.P.siku?.[1];
      t1.updateMatrix(); s1?.updateMatrix();
      M_HP.copy(t1.matrix); if (s1) M_HP.multiply(s1.matrix);
      P_HP.set(0, s1 ? -0.32 : -0.56, -0.02).applyMatrix4(M_HP);
      o.hp.position.set(tinggi ? P_HP.x : P_HP.x * 0.25, P_HP.y + (tinggi ? 0.02 : 0.01), P_HP.z - 0.015);
      o.hp.rotation.set(tinggi ? 0.12 * naik : 0.16 * naik, 0, tinggi ? 0.06 : PI / 2);
    }
    const kilat = (wk * 0.4) % 1; o.sorot.material.opacity = naik * (tinggi ? 0.55 : kilat < 0.07 && !kini.tenang ? 1 : 0.25); o.sorot.scale.setScalar(!tinggi && kilat < 0.07 && !kini.tenang ? 1 : 0.42);
  }
  const mencibir = (o, n, dt, putar = 0) => { const wk = kini.wk + n * 1.9, f = (wk * 0.22) % 1, tunjuk = mulus(f / 0.08) * (1 - mulus((f - 0.4) / 0.1)); lengan(o, [0.3, 0, 0.15], [antara(0.3, 1.3 + sin(wk * 9) * 0.1, tunjuk), 0, antara(-0.15, 0.02, tunjuk)], dt, 7); siku(o, [1.05, 0, 0.55 * (1 - tunjuk * 0.3)], [antara(1.05, 0.25, tunjuk), 0, antara(-0.55, 0, tunjuk)], dt, 7); lentur(o.P.badan.rotation, -0.05 * tunjuk, putar + sin(wk * 3.4) * 0.09 * (1 - tunjuk), 0, 7, dt); }; // geleng-geleng sambil bersedekap, lalu menunjuk

  function gerakTonton(t, w, dt) {
    const pusat = lakon.temu; tonton.forEach((o, n) => {
      const { P } = o, L = lakon.tonton[n]; if (!L) { if (o.lanjut) lanjut(o, null, dt); return; }
      const usai = w.usai + n * 17; if (t >= usai) { const turun = 1 - mulus((t - usai) / 24); if (o.hp) { o.hp.visible = turun > 0.5; o.sorot.material.opacity = 0; } return lanjut(o, L.pulang, dt); }
      if (t <= L.waktu[0]) return; P.g.visible = true; o.lanjut = null; const gerak = jalan(o, L.datang, tempuh(t, L.waktu), dt); P.g.position.y += tanah(o.x);
      if (gerak > 0.35) return ayun(o, dt); diam(o); lihat(o, ...(w.gedor && t < w.mundur[0] ? [0.8, 0] : t < w.bicara - 50 ? [1, -3] : pusat), dt, 5); if (o.gaya === 'sinis') mencibir(o, n, dt); else merekam(o, n, dt, mulus((t - L.waktu[1] + 12) / 30));
    });
  }

  // Pemotor yang menepi di bahu kiri: datang dari belakang, berhenti, menurunkan satu kaki, merekam atau berkomentar, lalu jalan lagi
  function gerakOjek(t, w, dt) {
    ojek.forEach((o, n) => {
      const { x, z, mulai } = MENEPI[n], { P, m } = o, pergi = w.usai + 46 + n * 40; if (o.maju) return; if (t < mulai) return;
      if (!m.visible) { m.visible = true; m.userData.pengendara.visible = true; } const q = min(1, (t - mulai) / 165), maju = 1 - (1 - q) ** 2.2; o.xm = -(JALAN + x) - pos.v; o.zm = antara(17 + n * 3, z, maju); o.ym = -0.34 * mulus((q - 0.72) / 0.28);
      const naik = mulus((t - mulai - 165) / 34) * (1 - mulus((t - pergi) / 30)); if (q >= 1 && t < pergi + 34) duduk(o, naik, () => (o.gaya === 'sinis' ? mencibir(o, n + 3, dt, -0.95 * naik) : merekam(o, n + 3, dt, naik, -0.95 * naik)), dt); else { P.g.visible = false; m.userData.pengendara.visible = true; }
      if (t >= pergi + 34) { o.maju = true; o.v = 0; } taruh(o);
    });
  }
  function duduk(o, naik, gaya, dt) {
    const { P, m } = o; if (!P.g.visible) { P.g.visible = true; P.tangan.forEach((r) => r.rotation.set(0.65, 0, 0)); P.siku?.forEach((r) => r.rotation.set(0.52, 0, 0)); P.badan.rotation.set(-0.12, 0, 0); } m.userData.pengendara.visible = false; const y = o.ym; P.g.position.set(o.xm + sin(y) * 0.27, 0.12, o.zm + Math.cos(y) * 0.27); P.g.rotation.y = y; o.x = P.g.position.x; o.z = P.g.position.z;
    P.kaki.forEach((k, i) => { k.rotation.set(antara(1.35, i ? 1.35 : 0.5, naik), 0, (i ? 0.1 : -0.1 - 0.28 * naik)); P.lutut[i].rotation.x = antara(-1.35, i ? -1.35 : -0.42, naik); }); if (naik > 0.02) gaya(); else { lengan(o, [0.65], [0.65], dt, 9); siku(o, [0.52], [0.52], dt, 9); lentur(P.badan.rotation, -0.12, 0, 0, 7, dt); if (o.hp) o.hp.visible = false; }
  }
  const taruh = (o) => { o.m.position.set(g.position.x + o.xm, 0, o.zm); o.m.rotation.set(0, o.ym, 0); };

  // Yang sudah selesai menonton terus berjalan walaupun adegannya sudah lewat. geser = jarak jalan bergeser sejak gambar sebelumnya
  function lepasan(dt, geser) {
    let ada = false; for (const o of ramai) {
      if (o.m) { if (!o.m.visible) continue; if (o.maju) { o.v = min(11, o.v + 3.4 * dt); o.zm += geser - o.v * dt; susul(o, 'ym', 0, 2.2, dt); susul(o, 'xm', -(JALAN + MENEPI[ojek.indexOf(o)].x) - g.position.x, 2, dt); taruh(o); if (o.zm < -96 || o.zm > 18) { o.m.visible = o.maju = false; continue; } } else if (!lakon) { o.zm += geser; taruh(o); o.P.g.visible = false; o.m.userData.pengendara.visible = true; o.maju = true; o.v = 0; } ada = true; continue; }
      if (!o.P.g.visible) continue; if (o.lanjut && geser) for (const p of o.lanjut.garis.points) p.z += geser; if (o.lanjut && geser) { o.lanjut.garis.updateArcLengths(); o.z += geser; } if (!lakon) { if (o.lanjut) lanjut(o, null, dt); else lanjut(o, pergi(o.x, o.z, Math.sign(o.x + g.position.x) || -1, 0), dt); if (o.hp) { o.hp.visible = false; o.sorot.material.opacity = 0; } }
      if (o.z > 13 || o.z < -96) { o.P.g.visible = false; o.lanjut = null; o.ada = false; } else ada = true;
    }
    return ada;
  }

  function gerakKorban(t, w, dt) {
    const o = korban, { P } = o, L = lakon; P.g.visible = true;
    if (L.motor) {
      const k = t < w.turun[1] ? mulus(t / w.turun[1]) : t >= w.naik[0] ? 1 - mulus((t - w.naik[0]) / (w.naik[1] - w.naik[0])) : 1; if (motorM) motorM.userData.pengendara.visible = t >= w.naik[1]; if (t >= w.naik[1]) { P.g.visible = false; return; }
      if (t < w.datang[0] || t >= w.naik[0]) { // turun dari jok, atau naik lagi
        o.x = antara(L.jok[0], L.tepi[0], k); o.z = antara(L.jok[1], L.tepi[1], k); P.g.position.set(o.x, antara(0.12, 0, k) + sin(PI * k) * 0.12, o.z); hadap(P.g, L.y, t < 2 ? 1e3 : 9, dt); P.kaki.forEach((q, i) => { q.rotation.set(antara(1.35, 0, k), 0, (i ? 1 : -1) * sin(PI * k) * 0.35); P.lutut[i].rotation.x = antara(-1.35, 0, k); });
        lengan(o, [antara(1.05, 0.2, k)], [antara(1.05, 0.2, k)], dt, 12); lentur(P.badan.rotation, -0.12, 0, 0, 8, dt); o.ada = true; o.laju = 0; return;
      }
      P.kaki.forEach((q) => { q.rotation.z = 0; });
    }
    if (!L.motor) { // buka pintu, turun, dan kebalikannya waktu kembali
      const naik = t >= w.naik[0], v = naik ? 1 - min(1, (t - w.naik[0] - 6) / (w.naik[1] - w.naik[0] - 18)) : min(1, (t - w.turun[0] - 8) / (w.turun[1] - w.turun[0] - 8)), buka = naik ? v > 0.2 : t > w.turun[0]; ayunkan(daun, buka ? 1 : 0, buka ? 5.6 : 7, buka ? 0.82 : 1, dt); bukaSopir(L.m, daun.x < 0.006 && !buka ? 0 : min(1.05, max(0, daun.x)));
      if (naik || t < w.turun[1]) { P.g.visible = !(naik && daun.x < 0.006 && !buka); dudukBerdiri(o, max(0, min(1, v)), dt, naik); if (!naik && t > w.datang[0]) { L.datang.getPointAt(tempuh(t, w.datang), T); o.x += T.x - L.tepi[0]; o.z += T.z - L.tepi[1]; P.g.position.x = o.x; P.g.position.z = o.z; susul(o, 'laju', 1, 5, dt); } else o.laju = 0; return; }
    }
    const q = tempuh(t, w.datang), pulang = t >= w.pulang[0]; let bergerak;
    if (pulang) bergerak = jalan(o, L.pulang, tempuh(t, w.pulang), dt); else if (L.mundur && t >= w.mundur[0]) { // mundur selangkah karena pintunya mau dibuka
      const r = P.g.rotation.y, v = P.g.rotation; jalan(o, L.mundur, tempuh(t, w.mundur), dt); v.y = r; bergerak = 0; } else bergerak = jalan(o, L.datang, q, dt);
    if (bergerak > 0.35 || (!pulang && q < 0.5)) return ayun(o, dt);
    if (pulang) return;
    if (w.gedor && t < w.mundur[0]) { lihat(o, 0.6, 0.45, dt, 9); diam(o); const ph = (t - w.gedor[0]) / w.jeda; if (ph >= -0.6) hantam(o, ph, 1.5, t >= w.gedor[0] && t < w.gedor[1], w.massa ? 0.24 : 0.16); return; }
    lihat(o, ...(t < w.bicara - 40 && !L.mundur ? [0.9, -1.5] : L.bapak), dt, 6); if (!L.mundur || t > w.mundur[1]) diam(o);
    if (t < w.bicara - 4) ngomel(o, dt); else if (t < w.luluh) { lengan(o, [0.35, 0, -0.62], [0.35, 0, 0.62], dt); lentur(P.badan.rotation, 0.02, 0, 0, 6, dt); } // berkacak pinggang sambil mendengarkan
    else if (t < w.salam[0]) { lengan(o, [0.1], [0.5, 0, -0.1], dt); lentur(P.badan.rotation, 0, 0, 0, 6, dt); } else if (t < w.salam[1]) salaman(o, t, w, dt); else { lengan(o, [0.08], [2.5 + sin(kini.wk * 9) * 0.1, 0, 0.12], dt); lentur(P.badan.rotation, 0, 0, 0, 6, dt); }
  }

  function gerakKawal(t, w, dt) {
    kawal.forEach((o, i) => {
      const { P } = o, tunda = i * 10, pulang = t >= w.kawalP[0] + tunda, q = pulang ? tempuh(t - tunda, w.kawalP) : tempuh(t - tunda, w.kawal), c = pulang ? 1 - q : q; P.g.visible = t > w.kawal[0] + tunda && !(pulang && c < 0.004); if (!P.g.visible) { o.ada = false; return; }
      const bergerak = jalan(o, (pulang ? lakon.kawalP : lakon.kawal)[i], q, dt); if (bergerak > 0.35 || c < 0.5) { ayun(o, dt); keluar(o, c); return; }
      lihat(o, ...(lakon.mundur && t < w.mundur[0] ? [1.66, 0.4] : lakon.orang), dt, 6);
      if (w.gedor && t < w.luluh) { const l = sin(kini.wk * 4.2 + i * 1.3) * 0.16; lengan(o, [1.12 + l, 0, 0.2], [1.12 + l, 0, -0.2], dt); lentur(P.badan.rotation, -0.12, 0, 0, 6, dt); } // telapak ke depan, naik turun: "sabar, sabar"
      else { lengan(o, [0.62, 0, 0.5], [0.62, 0, -0.5], dt); lentur(P.badan.rotation, 0, 0, 0, 6, dt); } // berjaga dengan tangan terlipat di depan
    });
  }

  function bereskan(habis = true) { // habis = false: adegannya saja yang selesai, penontonnya masih berjalan
    if (motorM) motorM.userData.pengendara.visible = true; if (rumah) tandaM.userData.tanda.position.copy(rumah); for (const o of semua) { o.ada = false; o.P.g.visible = false; } if (korban) { korban.ada = false; korban.P.g.visible = false; }
    if (lakon) { bukaPintu(0); pintu.x = pintu.v = 0; bukaSopir(null, 0); daun.x = daun.v = 0; } if (habis) { for (const o of ramai) { o.ada = o.maju = false; o.lanjut = null; o.P.g.visible = false; if (o.m) o.m.visible = false; } g.visible = false; } lakon = korban = motorM = rumah = tandaM = null;
  }
  const bayangi = (daftar) => { for (let i = 0; i < bayangan.count; i++) { const o = daftar[i]; if (!o) O.position.set(0, -5, 0); else O.position.set(o.P.g.position.x, o.P.g.visible && !o.m ? 0.03 + tanah(o.P.g.position.x) : -5, o.P.g.position.z); O.updateMatrix(); bayangan.setMatrixAt(i, O.matrix); } bayangan.instanceMatrix.needsUpdate = true; };

  return {
    // dt = detik; 0 waktu dijeda, jadi semuanya diam di tempat
    gambar(s, dt, wk, tenang, geser = 0) {
      const m = s.maaf, w = m && WAKTU_MAAF[m.jenis], main = s.screen === 'PLAYING' || s.screen === 'PAUSED'; ayunkan(goyang, 0, 17, 0.16, dt);
      if (!m) for (const k of s.lalu) if (k.cegat && k.jenis === 'motor' && model.get(k)?.userData.pengendara) dariMotor(model.get(k).userData); // disiapkan selagi motornya masih mengejar
      if (!main) { if (g.visible) bereskan(); return; } if (lakon && lakon.k !== m?.k) bereskan(false); if (!m) { if (g.visible && dt) { kini = { s, wk, tenang }; if (!lepasan(dt, geser)) g.visible = false; bayangi([...semua, ...ramai]); } return; }
      kini = { s, wk, tenang }; if (!lakon) { const d = g.position.x - pos.v; for (const o of ramai) { o.x += d; if (o.m) { o.xm = (o.xm ?? 0) + d; } if (o.lanjut) { for (const p of o.lanjut.garis.points) p.x += d; o.lanjut.garis.updateArcLengths(); } } g.position.set(pos.v, 0, 0); if (pejabat.g.parent !== g) g.add(pejabat.g); lakon = siapkan(m.k, m.jenis); if (korban !== sopir && korban.P.g.parent !== g) g.add(korban.P.g); g.visible = true; } else if (!dt) return;
      const t = m.t - 1 + (s.alfa ?? 1), h = max(dt, 1e-4); lakon.t = t; lakon.w = w; lakon.diPintu = !!w.gedor || t < w.jalan[0] - 25 || t > w.balik[0] + 40; lepasan(h, geser); gerakBapak(t, w, h); gerakKorban(t, w, h); gerakKawal(t, w, h); gerakMassa(t, w, h); gerakTonton(t, w, h); gerakOjek(t, w, h);
      if (rumah) { const q = tandaM.userData.tanda.position; if (korban.P.g.visible) tandaM.worldToLocal(q.set(pos.v + korban.x + 0.12, 2.45 + (lakon.motor ? 0 : korban.P.g.position.y), korban.z)); else q.copy(rumah); } // tanda marahnya ikut orangnya, bukan motornya
      bayangi([korban, bapak, ...kawal, ...ramai]);
    },
    get lakon() { return lakon; },
    // waktu berjabat tangan: titik temunya dan arah tempat kamera melihat dari samping
    get salam() { if (!lakon || lakon.t < lakon.w.luluh - 6 || lakon.t > lakon.w.salam[1] - 14) return null; const [x, z] = lakon.temu, [a, b] = [lakon.orang, lakon.bapak], nx = a[1] - b[1], nz = b[0] - a[0], n = hypot(nx, nz) * (nz < 0 ? -1 : 1); return { x, z, nx: nx / n, nz: nz / n }; },
    // waktu sopirnya turun dan naik lagi: letak pintunya, dan dari sisi mana paling kelihatan
    get sopir() { if (!lakon?.pintu) return null; const { t, w } = lakon; if (t > w.datang[0] + 14 && t < w.naik[0] - 12) return null; const [x, z] = lakon.tepi; return { x, z, belakang: lakon.y > 0 ? 2 : 3.4 }; },
    get goyang() { return goyang.x; },
    // tempat balon ucapan: orangnya, bukan mobilnya
    balon(c) { if (!lakon) return null; const o = c.k === lakon.k ? korban : c.siapa === 'pejabat' ? bapak : c.siapa === 'pengawal' ? kawal[1] : c.siapa === 'penonton' ? [...tonton, ...ojek][c.ke] : c.ke >= 0 ? massa[c.ke] : null; return o?.P.g.visible ? o.P.g.position : null; },
    bereskan,
  };
}
