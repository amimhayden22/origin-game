import '@fontsource/league-spartan/700.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buatAlat, muatTekstur } from './alat.js';
import { warga } from './aset/index.js';
import { ASET, periksa } from './periksa.js';
import { GALERI, isiGaleri, TEKSTUR_V1 } from './pratinjau-berkas.js';
import { STATUS_ASET } from './status-aset.js';

// Halaman pratinjau 4 versi aset (aset.html):
//   V1 = versi asli dari Git (/@aset-v1/)
//   V2 = snapshot pembaruan pertama (/@aset-v2/)
//   V3 = dibuat dengan CloudAI-X/threejs-skills r188, snapshot (/@aset-v3/)
//   V4 = bentuk membulat; cuma aset yang punya catatan v4 di status-aset.js
// Versi terakhir tiap aset selalu dibaca dari file aktif di src/simulator/aset/, jadi editan langsung kelihatan.
const VERSI = ['v1', 'v2', 'v3', 'v4'];
const perVersi = (buat) => Object.fromEntries(VERSI.map((v) => [v, buat(v)]));
const $ = (id) => document.getElementById(id);
const kanvas = $('kanvas'), ringkasan = $('ringkasan'), info = $('info'), atur = $('atur');
const pembatas = [1, 2, 3].map((i) => $(`pembatas-${i}`)), label = perVersi((v) => $(`label-${v}`));

const r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true });
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true;
const kam = new THREE.PerspectiveCamera(40, 1, 0.02, 900);
const putar = new OrbitControls(kam, kanvas); putar.enableDamping = true;
const envTex = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;

function buatAdegan() {
  const adegan = new THREE.Scene();
  adegan.environment = envTex;
  const hemi = new THREE.HemisphereLight();
  const surya = new THREE.DirectionalLight();
  surya.position.set(7, 11, -8); surya.castShadow = true; surya.shadow.mapSize.set(2048, 2048);
  Object.assign(surya.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); surya.shadow.normalBias = 0.03;
  const lantai = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8d93a3', roughness: 1 }));
  lantai.receiveShadow = true; lantai.position.y = -0.004;
  const kisi = new THREE.GridHelper(40, 40, '#5b6480', '#7b8398');
  adegan.add(hemi, surya, lantai, kisi);
  return { adegan, hemi, surya, lantai };
}

const panggung = perVersi(buatAdegan);

// Muat modul V1 (Git) serta V2 dan V3 (snapshot src/simulator/aset-v2/ dan aset-v3/) lewat plugin Vite dev
async function muatVersi(url) {
  try {
    const mod = await import(/* @vite-ignore */ url);
    if (mod?.ASET && Object.keys(mod.ASET).length) return mod;
  } catch (e) { console.warn('Gagal memuat', url, e); }
  return null;
}
const AKTIF = { ASET, periksa };
const [modV1, modV2, modV3] = await Promise.all(['v1', 'v2', 'v3'].map((v) => muatVersi(`/@aset-${v}/src/simulator/periksa.js`)));
const statusById = new Map(STATUS_ASET.filter((s) => s.id).map((s) => [s.id, s]));
const punyaV4 = (id) => !!statusById.get(id)?.v4, terbaru = (id) => (punyaV4(id) ? 'v4' : 'v3');
// modul yang dipakai untuk satu aset di satu versi, atau null kalau versinya tidak ada
const modul = (v, id) => {
  const m = v === terbaru(id) ? AKTIF : { v1: modV1, v2: modV2, v3: modV3 }[v];
  return m?.ASET?.[id] ? m : null;
};
const versiAda = (id) => (id ? VERSI.filter((v) => modul(v, id) && (statusById.get(id)?.versi ?? VERSI).includes(v)) : []);
const bisaBanding = (id) => statusById.get(id)?.status === 'sudah' && versiAda(id).length > 1;
const teksVersi = (daftarV) => daftarV.map((v) => v.toUpperCase()).join(' · ');

const citra = await muatTekstur(), citraV1 = { ...citra }; await document.fonts.ready;
await Promise.all(Object.entries(TEKSTUR_V1).map(async ([n, alamat]) => { const i = new Image(); i.src = alamat; await i.decode(); citraV1[n] = i; }));
const citraUntuk = (v, id) => (v === terbaru(id) ? citra : citraV1); // panel versi lama memakai tekstur lama
const alatV = perVersi(() => null), kiniV = perVersi(() => null), acuanV = perVersi(() => null);

let malam = false, bergerak = !matchMedia('(prefers-reduced-motion: reduce)').matches, tampilInfo = true, t = 0;
let modeTabel = true, modeLihat = 'semua', saringan = 'semua', idAktif = null;

// Jalankan pemeriksaan sekali untuk mengisi statistik tiap versi di tabel & sidebar
const cekV = perVersi(() => new Map()), cekAkhir = (id) => cekV[terbaru(id)].get(id);
{
  const aTmp = perVersi(() => buatAlat({ citra }));
  for (const id of Object.keys(ASET)) {
    for (const v of versiAda(id)) {
      try { cekV[v].set(id, modul(v, id).periksa(id, aTmp[v])); }
      catch (e) { cekV[v].set(id, { segitiga: 0, gambar: 0, masalah: [e.message] }); }
    }
  }
}

function terapkanCahaya(p, a) {
  p.adegan.background = new THREE.Color(malam ? '#161b33' : '#b9869a');
  p.lantai.material.color.set(malam ? '#4a5064' : '#8d93a3');
  p.hemi.color.set(malam ? '#7683ad' : '#8ea4e8'); p.hemi.groundColor.set('#453042'); p.hemi.intensity = malam ? 0.6 : 0.95;
  p.surya.color.set(malam ? '#c3cdea' : '#ffb87a'); p.surya.intensity = malam ? 0.8 : 2.4;
  p.adegan.environmentIntensity = malam ? 0.25 : 0.6;
  a?.uSekitar.value.setRGB(...(malam ? [0.13, 0.14, 0.23] : [0.46, 0.33, 0.40]));
}
function cahaya() { for (const v of VERSI) terapkanCahaya(panggung[v], alatV[v]); }

function daftarPanel() {
  const ada = versiAda(idAktif);
  if (modeLihat === 'semua' && ada.length > 1) return ada;
  if (modeLihat === '2v' && ada.length > 1) return ada.slice(-2);
  return [ada.includes(modeLihat) ? modeLihat : terbaru(idAktif)];
}

function perbaruiKontrolMode() {
  const ada = versiAda(idAktif), banyak = ada.length > 1;
  if (idAktif && (['semua', '2v'].includes(modeLihat) ? !banyak : !ada.includes(modeLihat))) modeLihat = terbaru(idAktif);
  $('mode-semua').disabled = $('mode-2v').disabled = !banyak;
  if (banyak) $('mode-2v').textContent = ada.slice(-2).map((v) => v.toUpperCase()).join(' vs ');
  for (const v of VERSI) $(`mode-${v}`).disabled = !ada.includes(v);
  for (const m of ['semua', '2v', ...VERSI]) $(`mode-${m}`).setAttribute('aria-pressed', modeLihat === m);
  info.hidden = modeTabel || !tampilInfo;
  $('toggle-info').setAttribute('aria-pressed', tampilInfo);

  const aktif = modeTabel ? [] : daftarPanel(), n = aktif.length;
  pembatas.forEach((el, i) => { el.hidden = i >= n - 1; el.style.left = `${((i + 1) / n) * 100}%`; });
  for (const v of VERSI) label[v].hidden = !aktif.includes(v);
  aktif.forEach((v, i) => { label[v].style.left = `${((i + 0.5) / n) * 100}%`; });
}

function daftar() {
  const grup = Map.groupBy ? Map.groupBy(Object.entries(ASET), ([, a]) => a.grup) : new Map(Object.entries(Object.entries(ASET).reduce((o, e) => ((o[e[1].grup] ??= []).push(e), o), {})));
  $('daftar').replaceChildren(...[...grup].flatMap(([nama, isi]) => {
    const h = document.createElement('h2'); h.textContent = nama;
    return [h, ...isi.map(([id, a]) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id;
      const judul = document.createElement('span'); judul.textContent = a.nama; b.append(judul);
      const cek = cekAkhir(id), st = statusById.get(id)?.status;
      const tag = document.createElement('span');
      if (cek?.masalah.length) { tag.className = 'tag tag--cek'; tag.textContent = 'cek'; }
      else if (punyaV4(id)) { tag.className = 'tag tag--v4'; tag.textContent = versiAda(id).length > 1 ? `${versiAda(id).length}V` : 'baru'; }
      else if (st === 'sudah') { tag.className = 'tag tag--v3'; tag.textContent = '3V'; }
      else if (st === 'tetap') { tag.className = 'tag tag--belum'; tag.textContent = 'asli'; }
      else { tag.className = 'tag tag--belum'; tag.textContent = 'belum'; }
      b.append(tag);
      b.onclick = () => { location.hash = id; };
      return b;
    })];
  }), ...(() => {
    const h = document.createElement('h2'); h.textContent = 'Tekstur & Suara';
    return [h, ...STATUS_ASET.filter((s) => s.galeri).map((s) => {
      const b = document.createElement('button'), judul = document.createElement('span'), tag = document.createElement('span'); b.type = 'button'; b.dataset.galeri = s.galeri; judul.textContent = GALERI[s.galeri].judul;
      tag.className = s.v4 ? 'tag tag--v4' : 'tag tag--v3'; tag.textContent = s.v4 ? 'baru' : '2V'; b.append(judul, tag); b.onclick = () => { location.hash = s.galeri; }; return b;
    })];
  })());
}

function renderTabel() {
  const sudah = STATUS_ASET.filter((s) => s.status === 'sudah' && !s.versi).length;
  const belum = STATUS_ASET.filter((s) => s.status === 'belum').length;
  const sudahV4 = STATUS_ASET.filter((s) => s.v4).length;
  const total3d = Object.keys(ASET).length;
  const lolos3d = Object.keys(ASET).filter((id) => !cekAkhir(id)?.masalah.length).length;

  const buatKpi = (label, nilai, kelas = '') => {
    const d = document.createElement('div'); d.className = 'kpi';
    const l = document.createElement('div'); l.className = 'kpi__label'; l.textContent = label;
    const n = document.createElement('div'); n.className = `kpi__nilai ${kelas}`; n.textContent = nilai;
    d.append(l, n); return d;
  };
  $('kpi').replaceChildren(
    buatKpi('Sudah punya V2 & V3', `${sudah} entri`, 'kpi__nilai--ok'),
    buatKpi('Sudah punya V4', `${sudahV4} entri`, 'kpi__nilai--ok'),
    buatKpi('Belum diperbarui', `${belum} entri`, 'kpi__nilai--belum'),
    buatKpi('Cek otomatis versi terbaru', `${lolos3d} / ${total3d} lolos`, lolos3d === total3d ? 'kpi__nilai--ok' : ''),
    buatKpi('Mode berdampingan', modV1 && modV2 && modV3 ? 'Aktif (V1 sampai V4)' : 'Sebagian'),
  );

  const pilihanSaring = [
    ['semua', `Semua (${STATUS_ASET.length})`],
    ['v4', `Sudah V4 (${sudahV4})`],
    ['sudah', `Sudah V3 (${sudah})`],
    ['belum', `Belum (${belum})`],
    ['Kendaraan', 'Kendaraan'],
    ['Orang & Poster', 'Orang & Poster'],
    ['Lingkungan', 'Lingkungan'],
    ['Barang', 'Barang'],
    ['Tekstur & Suara', 'Tekstur & Suara'],
  ];
  $('saring').replaceChildren(...pilihanSaring.map(([kunci, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.setAttribute('aria-pressed', saringan === kunci);
    b.onclick = () => { saringan = kunci; renderTabel(); };
    return b;
  }));

  const baris = STATUS_ASET.filter((s) => {
    if (saringan === 'semua') return true;
    if (saringan === 'v4') return !!s.v4;
    if (saringan === 'sudah' || saringan === 'belum') return s.status === saringan && !s.versi;
    return s.grup === saringan;
  });

  const fmt = (n) => n.toLocaleString('id-ID');
  const labelStatus = { sudah: ['V1 · V2 · V3', 'lencana--sudah'], belum: ['Belum diperbarui', 'lencana--belum'], tetap: ['Tetap V1 asli', 'lencana--tetap'] };
  $('isi-tabel').replaceChildren(...baris.map((s) => {
    const tr = document.createElement('tr');
    const bisa3d = !!(s.id && ASET[s.id]), ada = bisa3d ? versiAda(s.id) : [], banding = bisa3d && bisaBanding(s.id);
    if (bisa3d) { tr.className = 'bisa-klik'; tr.onclick = () => { location.hash = s.id; }; }
    else if (s.galeri) { tr.className = 'bisa-klik'; tr.onclick = () => { location.hash = s.galeri; }; }

    const tdGrup = document.createElement('td'); tdGrup.textContent = s.grup;
    const tdNama = document.createElement('td');
    const namaEl = document.createElement('div'); namaEl.className = 'nama-aset'; namaEl.textContent = s.nama;
    const berkasEl = document.createElement('code'); berkasEl.className = 'berkas-aset'; berkasEl.textContent = s.berkas;
    tdNama.append(namaEl, berkasEl);

    const tdStatus = document.createElement('td');
    const [teksSt, kelasSt] = s.v4 ? [s.versi?.length === 1 ? 'Baru di V4' : teksVersi(s.versi ?? VERSI), 'lencana--v4'] : s.versi ? [teksVersi(s.versi), 'lencana--sudah'] : labelStatus[s.status];
    const pil = document.createElement('span'); pil.className = `lencana ${kelasSt}`; pil.textContent = teksSt;
    tdStatus.append(pil);

    const tdKet = document.createElement('td'); tdKet.className = 'ket-aset';
    if (s.status === 'sudah') {
      for (const [v, judul] of [['v2', 'V2: '], ['v3', 'V3 (+Skills): '], ['v4', 'V4: ']]) {
        if (!s[v]) continue;
        const p = document.createElement('div'), b = document.createElement('b'); if (v !== 'v2') p.className = `ket-${v}`; b.textContent = judul; p.append(b, s[v]); tdKet.append(p);
      }
    } else {
      tdKet.textContent = s.v3 || s.v2;
    }

    const tdCek = document.createElement('td'); tdCek.className = 'cek-aset';
    if (bisa3d) {
      const akhir = cekAkhir(s.id), spec = ASET[s.id], semua = (banding ? ada : [terbaru(s.id)]).map((v) => cekV[v].get(s.id));
      if (akhir?.masalah.length) {
        tdCek.classList.add('cek-aset--gagal'); tdCek.textContent = `${akhir.masalah.length} masalah`;
      } else if (akhir) {
        tdCek.textContent = banding ? semua.map((c) => fmt(c.segitiga)).join(' → ') : `${fmt(akhir.segitiga)} tri`;
        const sub = document.createElement('small'), mesh = semua.map((c) => c.gambar);
        sub.textContent = `batas ${fmt(spec.segitiga)} · mesh ${new Set(mesh).size > 1 ? mesh.join('→') : akhir.gambar}/${spec.gambar}`;
        tdCek.append(sub);
      }
    } else {
      tdCek.textContent = '—';
    }

    const tdAksi = document.createElement('td');
    if (bisa3d) {
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = banding ? 'lihat-btn lihat-btn--banding' : 'lihat-btn';
      btn.textContent = banding ? `Bandingkan ${ada.length}V →` : 'Lihat 3D →';
      btn.onclick = (e) => { e.stopPropagation(); location.hash = s.id; };
      tdAksi.append(btn);
    } else if (s.galeri) {
      const btn = document.createElement('button'), banding2 = s.versi?.length > 1; btn.type = 'button'; btn.className = banding2 ? 'lihat-btn lihat-btn--banding' : 'lihat-btn';
      btn.textContent = s.galeri === 'suara' ? 'Dengarkan 2V →' : banding2 ? 'Bandingkan 2V →' : 'Lihat gambar →'; btn.onclick = (e) => { e.stopPropagation(); location.hash = s.galeri; }; tdAksi.append(btn);
    } else {
      const sp = document.createElement('span'); sp.className = 'tanpa-3d'; sp.textContent = 'Non-pratinjau';
      tdAksi.append(sp);
    }

    tr.append(tdGrup, tdNama, tdStatus, tdKet, tdCek, tdAksi);
    return tr;
  }));
}

function pasangObjek(p, hasil, spec, alatDipakai, acuanSebelumnya) {
  if (acuanSebelumnya) p.adegan.remove(acuanSebelumnya);
  if (!hasil?.objek) return { acuan: null, tengah: new THREE.Vector3(), jalanan: false, ukuran: [1, 1, 1] };
  alatDipakai.beriBayang(hasil.objek);
  p.adegan.add(hasil.objek);
  const jalanan = hasil.ukuran[2] >= 50, [w, h, l] = hasil.ukuran;
  const kotak = new THREE.Box3().setFromObject(hasil.objek), tengah = kotak.getCenter(new THREE.Vector3());
  p.lantai.visible = !jalanan;
  if (!spec.lantai && !jalanan) { hasil.objek.position.y -= Math.min(0, kotak.min.y); tengah.y -= Math.min(0, kotak.min.y); }
  const ac = warga(alatDipakai, { nomor: 0 }).g;
  ac.position.set(-w / 2 - 0.7, 0, 0);
  if (jalanan) ac.position.set(9, 0.16, 20);
  ac.visible = $('acuan').getAttribute('aria-pressed') === 'true' && Math.max(w, h, l) > 0.7;
  p.adegan.add(ac);
  return { acuan: ac, tengah, jalanan, ukuran: [w, h, l] };
}

function tampilkan(tetap = false) {
  const hash = location.hash.slice(1);
  const id = ASET[hash] ? hash : null;
  const gantiAset = id !== idAktif;
  idAktif = id;
  const galeri = !id && GALERI[hash] ? hash : null; // tekstur dan suara
  modeTabel = !id;

  $('ke-status').toggleAttribute('aria-current', modeTabel && !galeri);
  for (const b of document.querySelectorAll('#daftar button')) b.toggleAttribute('aria-current', b.dataset.id === id);

  for (const b of document.querySelectorAll('#daftar button[data-galeri]')) b.toggleAttribute('aria-current', b.dataset.galeri === galeri);
  isiGaleri($('galeri'), galeri); $('galeri').hidden = !galeri;
  ringkasan.hidden = !modeTabel || !!galeri;
  kanvas.hidden = modeTabel;
  atur.hidden = modeTabel;
  if (modeTabel) { perbaruiKontrolMode(); return; }

  const stInfo = statusById.get(id);
  if (gantiAset) {
    modeLihat = bisaBanding(id) ? 'semua' : terbaru(id);
  }
  perbaruiKontrolMode();

  const a = ASET[id], akhir = terbaru(id), aniso = r.capabilities.getMaxAnisotropy();
  for (const v of VERSI) {
    if (kiniV[v]?.objek) panggung[v].adegan.remove(kiniV[v].objek);
    if (acuanV[v]) { panggung[v].adegan.remove(acuanV[v]); acuanV[v] = null; }
    alatV[v] = buatAlat({ citra: citraUntuk(v, id), anisotropi: aniso, mutu: 'tinggi' });
  }
  cahaya();
  info.replaceChildren();

  const tulis = (jenis, teks, ke = info) => { const e = document.createElement(jenis); e.textContent = teks; ke.append(e); return e; };
  tulis('h3', a.nama);
  tulis('code', `src/simulator/aset/${a.berkas}`);
  if (stInfo?.v4) {
    const p4 = document.createElement('p'), b4 = document.createElement('strong'); p4.className = 'catatan catatan--v4'; b4.textContent = 'V4: '; p4.append(b4, stInfo.v4);
    info.append(p4);
  } else if (stInfo?.status === 'sudah') {
    const p3 = document.createElement('p'); p3.className = 'catatan';
    const b3 = document.createElement('strong'); b3.textContent = 'V3 (+Skills): '; p3.append(b3, stInfo.v3);
    info.append(p3);
  } else if (stInfo?.v3) {
    const p = tulis('p', stInfo.v3); p.className = 'catatan';
  }

  for (const v of VERSI) {
    kiniV[v] = null;
    const m = modul(v, id); if (!m) continue;
    try { kiniV[v] = m.periksa(id, alatV[v]); }
    catch (e) { if (v === akhir) { tulis('li', e.message, tulis('ul', '')); console.error(e); } }
  }
  if (!kiniV[akhir]) return;

  const fmt = (n) => n.toLocaleString('id-ID');
  const dl = tulis('dl', '');
  const kAkhir = kiniV[akhir], dibanding = bisaBanding(id) ? versiAda(id).filter((v) => kiniV[v]) : [akhir];
  for (const [k, v] of [
    ['Status', stInfo?.status === 'sudah' ? (stInfo.versi?.length === 1 ? 'Baru di V4' : teksVersi(dibanding)) : stInfo?.status === 'tetap' ? 'Tetap V1 asli' : 'Belum diperbarui'],
    [`Ukuran ${akhir.toUpperCase()}`, `${kAkhir.ukuran.map((n) => n.toFixed(2).replace('.', ',')).join(' × ')} m`],
    ['Segitiga', `${dibanding.map((v) => fmt(kiniV[v].segitiga)).join(' → ')} / ${fmt(a.segitiga)}`],
    ['Mesh', `${dibanding.map((v) => kiniV[v].gambar).join(' → ')} / ${a.gambar}`],
  ]) { tulis('dt', k, dl); tulis('dd', v, dl); }
  if (kAkhir.masalah.length) { const u = tulis('ul', ''); for (const m of kAkhir.masalah) tulis('li', m, u); }

  let resUtama = null;
  for (const v of VERSI) {
    const res = pasangObjek(panggung[v], kiniV[v], modul(v, id)?.ASET[id] ?? a, alatV[v], acuanV[v]);
    acuanV[v] = res.acuan;
    if (v === akhir) resUtama = res;
  }

  if (!tetap && resUtama && kAkhir.objek) {
    const [w, h, l] = resUtama.ukuran;
    const nPanel = daftarPanel().length;
    const skalaJarak = nPanel === 4 ? 3.3 : nPanel === 3 ? 2.85 : nPanel === 2 ? 2.35 : 1.95;
    const j = resUtama.jalanan ? 34 : Math.max(w, h, l) * skalaJarak + 0.45;
    if (id === 'balai-warga') { putar.target.set(0, 3, -22); kam.position.set(-20, 21, 40); }
    else if (resUtama.jalanan) { putar.target.set(6, 1, 12); kam.position.set(-6, 9, 40); }
    else { putar.target.copy(resUtama.tengah); kam.position.set(resUtama.tengah.x - j * 0.62, resUtama.tengah.y + j * 0.38, resUtama.tengah.z - j * 0.72); }
    putar.update();
  }
}

const tombol = (id, f) => { $(id).onclick = () => { const v = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', v); f(v); }; };
const setMode = (m) => { modeLihat = m; perbaruiKontrolMode(); };
$('ke-status').onclick = () => { location.hash = 'status'; };
$('kembali-tabel').onclick = () => { location.hash = 'status'; };
for (const m of ['semua', '2v', ...VERSI]) $(`mode-${m}`).onclick = () => setMode(m);
$('gerak').setAttribute('aria-pressed', bergerak);
tombol('toggle-info', (v) => { tampilInfo = v; info.hidden = modeTabel || !tampilInfo; });
tombol('malam', (v) => { malam = v; cahaya(); });
tombol('gerak', (v) => { bergerak = v; });
tombol('acuan', () => tampilkan(true));
$('ulang').onclick = () => tampilkan(true);
addEventListener('hashchange', () => tampilkan());
addEventListener('keydown', (e) => {
  if (modeTabel || e.ctrlKey || e.metaKey || e.altKey) return;
  const m = ['semua', '2v', ...VERSI][e.key - 1]; if (m && !$(`mode-${m}`).disabled) setMode(m);
});

daftar();
renderTabel();
tampilkan();

let lalu = 0;
function gambar(w) {
  requestAnimationFrame(gambar);
  if (modeTabel) { lalu = w; return; }
  const dt = Math.min(0.05, (w - lalu) / 1000); lalu = w; if (bergerak) t += dt;
  const { clientWidth: l, clientHeight: h } = kanvas;
  if (!l || !h) return;
  const dpr = Math.min(devicePixelRatio, 2);
  if (kanvas.width !== Math.round(l * dpr) || kanvas.height !== Math.round(h * dpr)) {
    r.setPixelRatio(dpr); r.setSize(l, h, false);
  }

  const panel = daftarPanel();
  if (bergerak) {
    for (const v of panel) {
      const spec = modul(v, idAktif)?.ASET[idAktif];
      if (kiniV[v]?.objek && spec) spec.gerak?.(kiniV[v].hasil, t, alatV[v]);
    }
  }
  putar.update();

  if (panel.length > 1) {
    r.setScissorTest(true);
    const n = panel.length;
    for (let i = 0; i < n; i++) {
      const x0 = Math.floor((i * l) / n);
      const x1 = i === n - 1 ? l : Math.floor(((i + 1) * l) / n);
      const pw = Math.max(1, x1 - x0);
      const v = panel[i];
      kam.aspect = pw / h; kam.updateProjectionMatrix();
      r.setViewport(x0, 0, pw, h); r.setScissor(x0, 0, pw, h);
      r.render(panggung[v].adegan, kam);
    }
    r.setScissorTest(false);
  } else {
    r.setScissorTest(false);
    kam.aspect = l / h; kam.updateProjectionMatrix();
    r.setViewport(0, 0, l, h);
    r.render(panggung[panel[0]].adegan, kam);
  }
}
requestAnimationFrame(gambar);
