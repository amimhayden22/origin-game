import '@fontsource/league-spartan/700.css';
import '@fontsource/plus-jakarta-sans/500.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buatAlat, muatTekstur } from './alat.js';
import { warga } from './aset/index.js';
import { ASET, periksa } from './periksa.js';

// Halaman pratinjau aset (aset.html). Cahayanya mirip di game, tapi tanpa efek kamera dan jalan basah.
const $ = (id) => document.getElementById(id), kanvas = $('kanvas');
const r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true;
const adegan = new THREE.Scene(), kam = new THREE.PerspectiveCamera(40, 1, 0.02, 900), putar = new OrbitControls(kam, kanvas); putar.enableDamping = true;
adegan.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
const hemi = new THREE.HemisphereLight(), surya = new THREE.DirectionalLight(); surya.position.set(7, 11, -8); surya.castShadow = true; surya.shadow.mapSize.set(2048, 2048); Object.assign(surya.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); surya.shadow.normalBias = 0.03; adegan.add(hemi, surya);
const lantai = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8d93a3', roughness: 1 })); lantai.receiveShadow = true; lantai.position.y = -0.004;
const kisi = new THREE.GridHelper(40, 40, '#5b6480', '#7b8398'); adegan.add(lantai, kisi); // 1 kotak = 1 meter

const citra = await muatTekstur(); await document.fonts.ready;
let alat, kini = null, acuan = null, malam = false, bergerak = !matchMedia('(prefers-reduced-motion: reduce)').matches, t = 0;

function cahaya() {
  adegan.background = new THREE.Color(malam ? '#161b33' : '#b9869a'); lantai.material.color.set(malam ? '#4a5064' : '#8d93a3');
  hemi.color.set(malam ? '#7683ad' : '#8ea4e8'); hemi.groundColor.set('#453042'); hemi.intensity = malam ? 0.6 : 0.95; surya.color.set(malam ? '#c3cdea' : '#ffb87a'); surya.intensity = malam ? 0.8 : 2.4; adegan.environmentIntensity = malam ? 0.25 : 0.6; alat?.uSekitar.value.setRGB(...(malam ? [0.13, 0.14, 0.23] : [0.46, 0.33, 0.40]));
}
function daftar() {
  const grup = Map.groupBy ? Map.groupBy(Object.entries(ASET), ([, a]) => a.grup) : new Map(Object.entries(Object.entries(ASET).reduce((o, e) => ((o[e[1].grup] ??= []).push(e), o), {})));
  $('daftar').replaceChildren(...[...grup].flatMap(([nama, isi]) => {
    const h = document.createElement('h2'); h.textContent = nama;
    return [h, ...isi.map(([id, a]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a.nama; b.dataset.id = id; b.onclick = () => { location.hash = id; }; let salah = 1; try { salah = periksa(id, buatAlat({ citra })).masalah.length; } catch { /* galatnya tampil saat dibuka */ } if (salah) { const s = document.createElement('span'); s.textContent = 'cek'; b.append(s); } return b; })];
  }));
}
function tampilkan(tetap = false) {
  const id = ASET[location.hash.slice(1)] ? location.hash.slice(1) : 'mobil-pejabat', a = ASET[id];
  if (kini?.objek) adegan.remove(kini.objek); if (acuan) adegan.remove(acuan); alat = buatAlat({ citra, anisotropi: r.capabilities.getMaxAnisotropy(), mutu: 'tinggi' }); cahaya(); $('info').replaceChildren();
  for (const b of document.querySelectorAll('nav button')) b.toggleAttribute('aria-current', b.dataset.id === id);
  const tulis = (jenis, teks, ke = $('info')) => { const e = document.createElement(jenis); e.textContent = teks; ke.append(e); return e; };
  tulis('h3', a.nama); tulis('code', `src/simulator/aset/${a.berkas}`);
  try { kini = periksa(id, alat); } catch (e) { kini = null; tulis('li', e.message, tulis('ul', '')); console.error(e); return; }
  const dl = tulis('dl', ''); for (const [k, v] of [['Ukuran', `${kini.ukuran.map((n) => n.toFixed(2).replace('.', ',')).join(' x ')} m`], ['Segitiga', `${kini.segitiga} dari ${a.segitiga}`], ['Mesh', `${kini.gambar} dari ${a.gambar}`]]) { tulis('dt', k, dl); tulis('dd', v, dl); }
  if (kini.masalah.length) { const u = tulis('ul', ''); for (const m of kini.masalah) tulis('li', m, u); }
  if (!kini.objek) return;
  alat.beriBayang(kini.objek); adegan.add(kini.objek); const jalanan = kini.ukuran[2] >= 50, [w, h, l] = kini.ukuran, kotak = new THREE.Box3().setFromObject(kini.objek), tengah = kotak.getCenter(new THREE.Vector3());
  lantai.visible = !jalanan; if (!a.lantai && !jalanan) { kini.objek.position.y -= Math.min(0, kotak.min.y); tengah.y -= Math.min(0, kotak.min.y); }
  acuan = warga(alat, { nomor: 0 }).g; acuan.position.set(-w / 2 - 0.7, 0, 0); if (jalanan) acuan.position.set(9, 0.16, 20); acuan.visible = $('acuan').getAttribute('aria-pressed') === 'true' && Math.max(w, h, l) > 0.7; adegan.add(acuan);
  if (!tetap) { const j = jalanan ? 34 : Math.max(w, h, l) * 1.9 + 0.35; if (jalanan) { putar.target.set(6, 1, 12); kam.position.set(-6, 9, 40); } else { putar.target.copy(tengah); kam.position.set(tengah.x - j * 0.62, tengah.y + j * 0.38, tengah.z - j * 0.72); } putar.update(); }
}
const tombol = (id, f) => { $(id).onclick = () => { const v = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', v); f(v); }; };
$('gerak').setAttribute('aria-pressed', bergerak); tombol('malam', (v) => { malam = v; cahaya(); }); tombol('gerak', (v) => { bergerak = v; }); tombol('acuan', () => tampilkan(true)); $('ulang').onclick = () => tampilkan(true);
addEventListener('hashchange', () => tampilkan()); daftar(); tampilkan();

let lalu = 0;
function gambar(w) {
  requestAnimationFrame(gambar); const dt = Math.min(0.05, (w - lalu) / 1000); lalu = w; if (bergerak) t += dt;
  const { clientWidth: l, clientHeight: h } = kanvas; if (kanvas.width !== Math.round(l * r.getPixelRatio()) || kanvas.height !== Math.round(h * r.getPixelRatio())) { r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(l, h, false); kam.aspect = l / h; kam.updateProjectionMatrix(); }
  const a = ASET[location.hash.slice(1)] ?? ASET['mobil-pejabat']; if (bergerak && kini?.objek) a.gerak?.(kini.hasil, t, alat); putar.update(); r.render(adegan, kam);
}
requestAnimationFrame(gambar);
