import * as THREE from 'three';
import { bantu } from './tempo.js';
import { bahanJalan, bahanSorotKabut, buatBerkas, buatCermin, buatDebu, buatHujan, buatKilau, buatLensa } from './efek3d.js';
import { buatHari, waktuDi } from './hari3d.js';
import { buatArmada, menghadapKamera } from './armada3d.js';
import { buatMaaf, WAKTU_MAAF } from './maaf3d.js';
import { TUJUAN } from './totot.js';
import { UKURAN, acak, buatAlat, pilih } from '../simulator/alat.js';
import { MUTU, URUTAN } from '../simulator/mutu.js';
import { air, asasin as buatAsasin, balaiWarga, bahanLangit as buatBahanLangit, burung as buatBurung, daunGugur, kerb as buatKerb, lampuJalan, LALU_LINTAS, mobilPatwal, mobilPejabat, motorPatwal, papanJalan, perabotJalan, pertigaan, pejabat as buatPejabat, pejabatAtap, pejalanKaki, pelataran, petir as buatPetir, pohonAngsana, pohonPalem, pohonTrembesi, anginPohon, poster, bahanPoster, rumput, sandal, semak, simpangJalan, tandaMarah as buatTanda, telur, tomat, trotoar, warga as buatWarga, WARNA_BARANG, buatKota } from '../simulator/aset/index.js';

export { muatTekstur } from '../simulator/alat.js';

// Panggung 3D untuk Simulator Pejabat Konoha. Hanya menggambar; semua aturan main ada di totot.js.
// Bentuk mobil, orang, pohon, dan lainnya ada di src/simulator/aset. File ini menata, menggerakkan, dan menyinarinya.
// Posisi dari totot.js (piksel) diubah ke meter: x / 15.5, y / 10. Maju = -z.
const kX = (x) => (x - 120) / 15.5, kZ = (y) => (y - 218) / 10;
const { BAHU, POTONG } = UKURAN, JUMLAH = 5;
const PI = Math.PI;

export function buatPanggung(canvas, { gambar: citra, mutu = 'sedang', saatTurun } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.type = THREE.PCFShadowMap;
  const alat = buatAlat({ citra, anisotropi: r.capabilities.getMaxAnisotropy(), mutu }), { alfaTex, landai, pijarTex, pijar, tekstur, std, kusam, uSekitar, uTembus, uHalus, beriBayang, BAHAN } = alat;
  const adegan = new THREE.Scene(), kam = new THREE.PerspectiveCamera(58, 1, 0.3, 420); kam.layers.enable(1);
  adegan.fog = new THREE.FogExp2('#c3d3dd', 0.004);

  let mutuKini = MUTU[mutu] ? mutu : 'sedang', P = MUTU[mutuKini]; // preset grafik yang sedang dipakai

  // ===== langit: siang berawan, senja, lalu malam. Warnanya diatur di hari3d.js =====
  const hariKini = buatHari(), arahSurya = new THREE.Vector3(0, 1, 0), arahBulan = new THREE.Vector3(0, 0, -1);
  // uSiang 1 = siang, 0 = senja; uMalam 0 = senja, 1 = malam; dipakai bersama oleh langit, gedung, dan cahaya
  const uMendung = { value: 0 }, uSiang = { value: 1 }, uMalam = { value: 0 }, uKabut = { value: new THREE.Vector3() };
  const nilaiLangit = { uSunDir: { value: arahSurya }, uMoonDir: { value: arahBulan }, uSiang, uMalam, uKabut, uMendung }, uNyala = { value: 1 }; // uNyala > 1 = benda menyala boleh lebih terang dari putih, supaya tertangkap bloom
  const bahanLangit = buatBahanLangit(alat, nilaiLangit);
  const langit = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), bahanLangit);
  langit.renderOrder = 3; adegan.add(langit); // digambar paling akhir, jadi hanya dihitung di celah yang tidak tertutup gedung dan pohon

  // pantulan cat mobil & kaca gedung: ruang kecil berisi langit yang sama, dipotret ulang sedikit demi sedikit saat hari makin gelap
  let pm = new THREE.PMREMGenerator(r); const ruang = new THREE.Scene(), panelR = [];
  ruang.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), buatBahanLangit(alat, nilaiLangit, false)));
  // panel terang di atas dan samping: garis cahaya yang meluncur di bodi mobil. Deretan gedung di kiri kanan ikut terpantul gelap.
  for (const [w, h, d, x, y, z, siang, senja, k] of [[8, 0.5, 30, 0, 18, 0, '#f4f8ff', '#c8d0ff', 4.2], [0.5, 8, 24, -22, 8, 0, '#cfe0f5', '#9db4ff', 2.2], [0.5, 8, 24, 22, 8, 0, '#ffedcf', '#ffa468', 3.2], [1, 9, 70, -30, 2, 0, '#8d8a84', '#4a4048', 0.5], [1, 9, 70, 30, 2, 0, '#6f7177', '#3c353f', 0.5]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()), C = (c, q) => new THREE.Color(c).multiplyScalar(q); m.position.set(x, y, z); ruang.add(m);
    panelR.push({ m, warna: [C(siang, k), C(senja, k), C(y > 12 ? '#8fa6e0' : '#ffc890', k * (y > 12 ? 0.1 : 0.4))] });
  }
  // Siang, senja, dan malam dipotret sekali saat memuat, lalu dicampur di GPU. (Memotret ulang di tengah permainan bikin tersendat.)
  let adaBayang = false, potret = [], campur = null, sisiC = 0, mC = 0, waktuP = 0;
  const layarC = new THREE.Scene(), kamC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bahanC = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, m: { value: 0 }, sisi: { value: 0 }, lod: { value: 0 } },
    vertexShader: 'varying vec2 u; void main() { u = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform samplerCube a, b; uniform float m, lod; uniform int sisi; varying vec2 u;
      void main() {
        vec3 d = sisi == 0 ? vec3(1.0, -u.y, -u.x) : sisi == 1 ? vec3(-1.0, -u.y, u.x) : sisi == 2 ? vec3(u.x, 1.0, u.y) : sisi == 3 ? vec3(u.x, -1.0, -u.y) : sisi == 4 ? vec3(u.x, -u.y, 1.0) : vec3(-u.x, -u.y, -1.0);
        gl_FragColor = mix(textureLod(a, d, lod), textureLod(b, d, lod), m);
      }`,
  });
  { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bahanC); q.frustumCulled = false; layarC.add(q); }
  function siapkanPantulan(atur) {
    potret = [0, 1, 2, 0].map((w) => { atur(w); for (const p of panelR) p.m.material.color.copy(p.warna[w]); return pm.fromScene(ruang, 0.03, 0.1, 100, { size: 128 }); });
    campur = potret[3]; adegan.environment = campur.texture; atur(0);
  }
  function potretPantulan() { // satu sisi kubus per frame, jadi hampir tidak terasa
    if (!campur || (sisiC === 0 && Math.abs(waktuP - mC) < 0.006)) return;
    if (sisiC === 0) mC = waktuP;
    const un = bahanC.uniforms, bersih = r.autoClear, i = mC < 1 ? 0 : 1; un.a.value = potret[i].texture; un.b.value = potret[i + 1].texture; un.m.value = mC - i; un.sisi.value = sisiC; r.autoClear = false;
    campur.texture.mipmaps.forEach((_, lod) => { un.lod.value = lod; r.setRenderTarget(campur, sisiC, lod); r.render(layarC, kamC); });
    r.setRenderTarget(null); r.autoClear = bersih; sisiC = (sisiC + 1) % 6;
  }
  const hemi = new THREE.HemisphereLight(); adegan.add(hemi);
  const atas = new THREE.DirectionalLight(); atas.shadow.bias = -0.0004; atas.shadow.normalBias = 0.03; atas.shadow.radius = 2.2;
  adegan.add(atas, atas.target); r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false;
  // Kamera bayangan dipaskan ke bagian jalan yang kelihatan saja, supaya setiap piksel petanya terpakai dan tepinya tajam.
  const kotakB = new THREE.Vector3(), putarB = new THREE.Matrix4(), NOL = new THREE.Vector3(), ATAS = new THREE.Vector3(0, 1, 0);
  function paskanBayangan(arah) {
    const depan = -P.jauh, belakang = 13, sisi = 15, c = atas.shadow.camera; atas.target.position.set(0, 0, (depan + belakang) / 2); atas.position.copy(arah).multiplyScalar(110).add(atas.target.position);
    if (!P.bayangan) return; putarB.lookAt(arah, NOL, ATAS).invert(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { kotakB.set(i & 1 ? sisi : -sisi, i & 2 ? 4 : 0, i & 4 ? depan : belakang).sub(atas.target.position).applyMatrix4(putarB); x0 = Math.min(x0, kotakB.x); x1 = Math.max(x1, kotakB.x); y0 = Math.min(y0, kotakB.y); y1 = Math.max(y1, kotakB.y); }
    c.left = x0; c.right = x1; c.bottom = y0; c.top = y1; c.near = 10; c.far = 210; c.updateProjectionMatrix();
  }

  // ===== iring-iringan =====
  const lampu = [];
  const strobo = (induk, x, y, z, w, warna, fase, ukuran) => {
    const m = new THREE.Mesh(w > 0.4 ? new THREE.CapsuleGeometry(0.06, w - 0.12, 4, 12).rotateZ(PI / 2).scale(1, 1, 1.8) : new THREE.BoxGeometry(w, 0.07, 0.05), new THREE.MeshBasicMaterial({ color: warna, toneMapped: false })); m.position.set(x, y, z);
    const p = pijar(warna, ukuran, 0); p.position.set(x, y + 0.04, z); induk.add(m, p); lampu.push({ m, p, warna: new THREE.Color(warna), fase });
  };
  // Lapisan bening cat mobil cuma dipakai kalau presetnya mengizinkan (catKilap). Nilai aslinya disimpan supaya bisa dikembalikan.
  const catBening = new Set(), aturKilap = (m) => { m.clearcoat = P.catKilap ? m.userData.kilap : 0; };
  const catatKilap = (g) => g.traverse(({ material: m }) => { if (m?.isMeshPhysicalMaterial && m !== BAHAN.polos && m.clearcoat > 0 && !catBening.has(m)) { m.userData.kilap = m.clearcoat; catBening.add(m); aturKilap(m); } });
  const pasangStrobo = (m) => { for (const l of m.userData.strobo ?? []) strobo(m, l.x, l.y, l.z, l.w, l.warna, l.fase, l.ukuran); return m; };
  const vip = mobilPejabat(alat), { bendera = [], pintu = new THREE.Group(), bukaAtap = () => {}, bukaPintu = (b) => { pintu.visible = b > 0; pintu.rotation.y = 1.05 * b; }, nodaMobil = () => {}, dada: DADA = { z: 0.3, tinggi: 1.52 } } = vip.userData;
  const kawal = pasangStrobo(mobilPatwal(alat)), patwal = [-1, 1].map((sisi) => pasangStrobo(motorPatwal(alat, { sisi })));
  adegan.add(vip, kawal, ...patwal); for (const m of [vip, kawal, ...patwal]) { beriBayang(m); catatKilap(m); }

  // sorot lampu depan di aspal
  const sorotTex = alfaTex(128, 256, (u, v) => { const lebarS = 0.16 + 0.34 * v, x = Math.abs(u - 0.5) / lebarS; return 0.95 * (1 - landai(0.45, 1, x)) * Math.pow(1 - v, 1.7) * landai(0, 0.04, v); });
  const bahanSorot = new THREE.MeshBasicMaterial({ map: sorotTex, color: '#fff2d6', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), bahanSorotNpc = bahanSorot.clone(), bahanEkor = menghadapKamera(new THREE.MeshBasicMaterial({ map: pijarTex, color: '#ff3040', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  const sorot = new THREE.Mesh(new THREE.PlaneGeometry(6, 15), bahanSorot); sorot.rotation.x = -PI / 2; sorot.position.set(0, 0.035, -10); sorot.layers.set(1); vip.add(sorot); // lapisan 1 = tidak ikut dicerminkan; bidang cahaya di aspal tidak kelihatan dari bawah
  const cahaya = new THREE.PointLight('#ff2f45', 0, 26, 1.6), cM = new THREE.Color('#ff2f45'), cB = new THREE.Color('#2f7bff'); adegan.add(cahaya);
  const genang = ['#ff2f45', '#2f7bff'].map((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 20), new THREE.MeshBasicMaterial({ map: pijarTex, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -PI / 2; m.layers.set(1); m.position.set(i ? 3 : -3, 0.04, 0); adegan.add(m); return m; });

  // ===== jalan dan kota =====
  const uGulir = { value: 0 }, jalanB = bahanJalan({ aspal: tekstur('aspal', true, 1, 1, { rendah: 2, sedang: 6 }[mutu] ?? 16), data: tekstur('data', false, 1, 1, { rendah: 1, sedang: 2 }[mutu] ?? 8) }, uGulir, uMalam, uKabut);
  const jalan = new THREE.Mesh(new THREE.PlaneGeometry(BAHU * 2, 300), jalanB.bahan); jalan.rotation.x = -PI / 2; jalan.position.z = -125; jalan.receiveShadow = true; adegan.add(jalan);
  // kilau lampu di aspal basah (Rendah dan Sedang) atau pantulan cermin sungguhan (Tinggi)
  const kilau = buatKilau(72, jalanB.un); adegan.add(kilau.mesh);
  const hujan = buatHujan(); adegan.add(hujan.mesh); let hujanK = 0, basahK = 0, mendungL = -1;
  const tanah = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), kusam('#39445a')); tanah.rotation.x = -PI / 2; tanah.position.set(0, -0.06, -120); tanah.renderOrder = 2; adegan.add(tanah);

  // ===== gedung dan pohon =====
  const isiKota = buatKota(BAHU + 15.5, uMalam, tekstur('dinding', false, 1, 1, 1), uSiang, uNyala);

  const POHON = { trembesi: pohonTrembesi(alat), angsana: pohonAngsana(alat), palem: pohonPalem(alat) }, SEMAK = semak(alat), GUGUR = daunGugur(alat), kawanan = buatBurung(alat), uAnginPohon = anginPohon(alat);

  adegan.add(GUGUR.jatuh.mesh, kawanan.mesh);

  // Orang yang tidak kelihatan tidak perlu dihitung letaknya tiap frame.
  const hemat = (g) => { const asli = g.updateMatrixWorld; g.updateMatrixWorld = function (paksa) { if (this.visible) asli.call(this, paksa); }; return g; };
  // Kaki berayun dari pinggul; lututnya menekuk saat kaki itu dibawa maju, jadi telapaknya tidak menyeret aspal.
  const melangkah = (kaki, lutut, fase, besar) => { kaki.rotation.x = Math.sin(fase) * besar; lutut.rotation.x = -(0.08 + Math.max(0, Math.cos(fase)) * 1.35) * besar; };

  // ===== NPC PEJALAN KAKI DI TROTOAR (Memfoto, Acuh, Jalan Sambil Dengerin Musik) =====
  const npcTrotoar = [];
  function buatNpcTrotoar(peran, sisiJalan, zAwal) {
    const { g, badan, kepalaG, kakiL, kakiR, lututL, lututR, lenganL, lenganR, kilat } = pejalanKaki(alat, { peran });
    const xPos = peran === 'foto'
      ? sisiJalan * acak(BAHU + 0.65, BAHU + 1.45)
      : sisiJalan * acak(BAHU + 1.35, BAHU + 2.75);
    g.position.set(xPos, 0.16, zAwal);

    const arahJalan = pilih([-1, 1]);
    if (peran === 'foto') {
      g.rotation.y = (sisiJalan > 0 ? PI / 2 : -PI / 2) + acak(-0.22, 0.22);
    } else if (peran === 'acuh') {
      g.rotation.y = (sisiJalan > 0 ? -PI / 2 : PI / 2) + acak(-0.7, 0.7);
    } else {
      g.rotation.y = arahJalan > 0 ? PI : 0;
    }

    g.traverse((c) => c.layers.set(1)); // tidak ikut di pantulan genangan
    const info = {
      g, badan, kepalaG, kakiL, kakiR, lututL, lututR, lenganL, lenganR, kilat,
      peran, arahJalan, kecepatan: acak(1.05, 1.45), bagian: peran === 'foto' ? 0 : ((npcTrotoar.length * 7) % 10) / 10,
      fase: acak(0, PI * 2), ryDasar: g.rotation.y,
    };
    npcTrotoar.push(info);
    return hemat(g);
  }

  // ===== akhir permainan: pejabat turun, warga berkumpul mengelilinginya =====
  const PUSAT_Z = -6; // titik kumpul, di depan mobil K 1
  const demo = hemat(new THREE.Group()); demo.visible = false; adegan.add(demo);
  const pejabat = buatPejabat(alat), POSTER = bahanPoster(alat); demo.add(pejabat.g);
  const warga = Array.from({ length: 22 }, (_, i) => {
    const w = buatWarga(alat, { nomor: i });
    // melingkar dua baris; sisi yang menghadap kamera dibiarkan terbuka supaya pejabatnya kelihatan
    const luar = i >= 9, n = luar ? 13 : 9, j = luar ? i - 9 : i, buka = luar ? 0.62 : 0.72, sudut = 0.42 + buka + (j / (n - 1)) * (PI * 2 - buka * 2), rad = (luar ? 3.35 : 2.05) + acak(-0.15, 0.2);
    w.tx = Math.sin(sudut) * rad; w.tz = Math.cos(sudut) * rad; w.fase = acak(0, 6); w.tunda = acak(0, 1.1) + (luar ? 0.5 : 0);
    if (luar && j % 3 === 1) { // pembawa poster
      const p = poster(alat); w.poster = p.g; w.kertas = p.kertas; w.nomor = ((j - 1) / 3) | 0; demo.add(w.poster);
    }
    demo.add(w.g); w.v = w.fl = 0; w.lengan = [new THREE.Vector3(), new THREE.Vector3()]; return w;
  });
  const bayangOrang = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: pijarTex, color: '#05070f', transparent: true, opacity: 0.55, depthWrite: false }), warga.length + 1); bayangOrang.frustumCulled = false; demo.add(bayangOrang);
  // jeruji penjara jika pejabat menabrak penyeberang saat menerobos lampu merah
  const selPenjara = (() => {
    const r = new alat.Rakit(), R = 0.85, T = 2.25;
    r.kotak('lantai', R * 2.1, 0.06, R * 2.1, 0, 0.03, 0).kotak('jeruji', R * 2.1, 0.07, R * 2.1, 0, T, 0);
    for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) {
      r.kotak('jeruji', 0.04, T, 0.04, i * 0.27, T / 2, s * R);
      if (Math.abs(i) < 3) r.kotak('jeruji', 0.04, T, 0.04, s * R, T / 2, i * 0.27);
    }
    const q = r.jadi({ lantai: std('#555d6e', 0.9), jeruji: std('#2c3342', 0.35, 0.82) });
    const papanSel = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.26), alat.tulisan('SEL TAHANAN', 256, 70, '#b92632', '#fff7f0', '700 34px "League Spartan", sans-serif', '#ffffff'));
    papanSel.position.set(0, T - 0.14, R + 0.03); q.add(papanSel);
    q.visible = false; beriBayang(q); demo.add(q); return q;
  })();
  // ===== dada dada: pejabat berdiri di atap K 1, dan "asasin" bersenjata telur, tomat, sandal, atau pistol air =====
  const diAtap = pejabatAtap(alat); diAtap.g.position.z = DADA.z; diAtap.g.visible = false; vip.add(diAtap.g);
  const peluru = Object.fromEntries(Object.entries({ telur, tomat, sandal, air }).map(([n, buat]) => { const m = buat(alat); m.visible = false; adegan.add(m); return [n, m]; }));
  const asasin = buatAsasin(alat), { pistol } = asasin;
  const pertanda = pijar('#ff4d5e', 3.4, 0.55), tapak = new THREE.Mesh(geoTapak(), new THREE.MeshBasicMaterial({ color: '#ff5a68', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); pertanda.position.y = 1.2; tapak.position.y = 0.05; asasin.g.add(pertanda, tapak); asasin.g.visible = false; adegan.add(hemat(asasin.g));
  function geoTapak() { return new THREE.RingGeometry(0.62, 0.78, 32).rotateX(-PI / 2); }
  const PERCIK = 40, percik = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 0), std('#ffffff', 0.5), PERCIK), butir = Array.from({ length: PERCIK }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })); percik.frustumCulled = false; percik.visible = false; adegan.add(percik);
  beriBayang(diAtap.g); beriBayang(asasin.g);
  // Semua sendi bergerak menuju pose tujuannya sedikit demi sedikit, jadi tidak ada pose yang meloncat waktu gerakannya berganti.
  // Pakai redaman kritis: mulainya pelan, berhentinya pelan, dan tidak bergoyang. Kecepatannya disimpan di WeakMap per benda.
  const dekati = (a, b, cepat, dt) => a + (b - a) * (1 - Math.exp(-cepat * dt)), lajuB = new WeakMap(), lajuDari = (o) => lajuB.get(o) ?? lajuB.set(o, {}).get(o);
  const susul = (o, n, ke, cepat, dt) => { const v = lajuDari(o), w = cepat * 2, beda = o[n] - ke, a = ((v[n] ?? 0) + w * beda) * dt, e = Math.exp(-w * dt); v[n] = ((v[n] ?? 0) - w * a) * e; return (o[n] = ke + (beda + a) * e); };
  const lentur = (r, x, y, z, cepat, dt) => { susul(r, 'x', x, cepat, dt); susul(r, 'y', y, cepat, dt); susul(r, 'z', z, cepat, dt); };
  const hadap = (o, ke, cepat, dt) => { const r = o.rotation; susul(r, 'y', r.y + Math.atan2(Math.sin(ke - r.y), Math.cos(ke - r.y)), cepat, dt); }; // lewat putaran terdekat
  // pegas teredam: geraknya mulai dan berhenti pelan, dan boleh berubah arah di tengah jalan tanpa loncat
  const pegas = () => ({ x: 0, v: 0 }), ayunkan = (o, ke, cepat, redam, dt) => { for (let sisa = dt; sisa > 0; sisa -= 1 / 120) { const h = Math.min(sisa, 1 / 120); o.v += (cepat * cepat * (ke - o.x) - 2 * redam * cepat * o.v) * h; o.x += o.v * h; } return o.x; };
  const gNaik = pegas(), gToleh = pegas(), gKepala = pegas(), gTangan = pegas(), gMiring = pegas(), gAtap = pegas(), antara = (a, b, t) => a + (b - a) * t;
  let lamaAsasin = 0, naikA = 0, lamaDada = 0, arahDada = 1, arahLempar = 1, lamaNoda = 0, kenaLalu = 0, percikT = 0, akhirAir = 0; const pMoncong = new THREE.Vector3(), PANJANG_AIR = 1.62, pL = new THREE.Vector3(), pK = new THREE.Vector3();
  function gambarDada(s, dtDetik, halus, vx) {
    // pejabat di atap: atapnya terbuka, dia berdiri sambil menegakkan badan, lalu menyapa satu sisi dan menoleh pelan ke sisi lain
    const berdiri = s.dada > 0; if (berdiri && lamaDada === 0) arahDada = -arahDada; lamaDada = berdiri ? lamaDada + dtDetik : 0;
    if (s.asasin) arahLempar = s.asasin.sisi;
    lamaNoda = s.noda ? lamaNoda + dtDetik : 0;
    const n = ayunkan(gNaik, berdiri ? 1 : 0, berdiri ? 7.5 : 12, berdiri ? 0.82 : 1, dtDetik); naikA = Math.min(1, Math.max(0, n)); const buka = ayunkan(gAtap, berdiri || n > 0.12 ? 1 : 0, 14, 1, dtDetik), tampak = berdiri || n > 0.015 || buka > 0.01; diAtap.g.visible = tampak;
    if (tampak) {
      const kena = !!s.noda && berdiri, sapu = Math.cos(PI * mulus((lamaDada - 0.45) / 2.1)), t = ayunkan(gToleh, kena ? arahLempar * 0.3 : berdiri ? arahDada * sapu * 0.72 : 0, kena ? 8 : 3.6, 1, dtDetik), kp = ayunkan(gKepala, kena ? arahLempar * 0.1 : berdiri ? arahDada * sapu * 0.78 : 0, kena ? 9 : 4.6, 1, dtDetik);
      const L = ayunkan(gTangan, berdiri && n > 0.5 ? 1 : 0, berdiri ? 7 : 13, berdiri ? 0.8 : 1, dtDetik), m = ayunkan(gMiring, Math.max(-0.2, Math.min(0.2, vx * 1.6)), 6, 0.45, dtDetik), jongkok = 1 - naikA;
      diAtap.g.position.y = antara(DADA.tinggi - 1.32, DADA.tinggi, n) + (tenang ? 0 : Math.sin(wk * 2.3) * 0.006);
      diAtap.g.rotation.z = m; diAtap.badan.rotation.set(-0.5 * jongkok - 0.05, t, 0); // minus = condong ke depan
      const w = wk * (tenang ? 5 : 10.5), lambai = Math.sin(w) * L, angguk = susul(halusD, 'angguk', Math.max(0, Math.sin(lamaDada * 2.6 - 0.8)) * 0.12 * L, 9, dtDetik);
      diAtap.kepala.rotation.set(0.42 * jongkok - angguk, kp, lambai * 0.03 - t * 0.12);
      const [kiri, kanan] = diAtap.lengan, sendikan = (q, x, z) => q.rotation.set(x, 0, z);
      // tangan kanan: siku terangkat, yang melambai lengan bawahnya; telapak menyusul sedikit terlambat
      sendikan(kanan.bahu, antara(0.35, 0.22, L), antara(0.06, 1.95, L) + lambai * 0.07); sendikan(kanan.siku, antara(1.9, 0.05, L), antara(0, 1.05, L) + lambai * 0.36); sendikan(kanan.telapak, 0, Math.sin(w - 0.9) * 0.24 * L);
      // tangan kiri: bertumpu di tepi atap
      sendikan(kiri.bahu, antara(0.35, 0.12, L), antara(-0.06, -0.62, L)); sendikan(kiri.siku, antara(1.9, 0.1, L), antara(0, 0.42, L)); sendikan(kiri.telapak, 0.9 * L, 0);
      // kena timpuk: asetnya yang mengatur gerak kaget dan nodanya, dihitung dari detik sejak kena
      if (s.noda) diAtap.terkena?.(s.noda, arahLempar, lamaNoda, tenang); diAtap.belepotan(s.noda, arahLempar, lamaNoda);
    } else { gNaik.x = gNaik.v = gTangan.x = gTangan.v = gAtap.x = gAtap.v = 0; }
    bukaAtap(tampak ? Math.min(1, Math.max(0, buka)) : 0);
    // asasin
    const a = s.asasin; asasin.g.visible = !!a; for (const n in peluru) peluru[n].visible = !!a && a.jenis === n && (!!a.dari || (a.fase === 'incar' && n !== 'air'));
    if (akhirAir > 0) akhirAir = Math.max(0, akhirAir - dtDetik);
    if (a) {
      const ax = kX(halus(a.xl, a.x)), az = kZ(halus(a.yl, a.y)), lari = a.fase === 'kabur', hx = pos.v - ax, hz = 0 - az, baru = lamaAsasin === 0; lamaAsasin += dtDetik;
      const masuk = mulus(lamaAsasin / 0.42), cepat = baru ? 1e3 : 1, gesit = a.fase === 'lempar' ? 22 : 9; // datang melompat dari balik pohon
      asasin.g.position.set(ax + a.sisi * 2.4 * (1 - masuk), (Math.abs(ax) > BAHU ? 0.16 : 0.02) + (tenang ? 0 : Math.sin(PI * masuk) * 0.55), az); asasin.g.scale.setScalar(0.35 + 0.65 * masuk);
      hadap(asasin.g, lari ? -a.sisi * PI / 2 : Math.atan2(-hx, -hz), 6 * cepat, dtDetik);
      const besar = susul(halusD, 'lariA', lari ? 0.8 : 0, 9 * cepat, dtDetik), l = Math.sin(wk * 14) * besar, air = a.jenis === 'air', ayun = a.fase === 'lempar' ? mulus(a.t / 9) : 0; for (let q = 0; q < 2; q++) melangkah(asasin.kaki[q], asasin.lutut[q], wk * 14 + q * PI, besar);
      lentur(asasin.tangan[1].rotation, lari ? l * 0.8 : air ? 1.5 : 3.0 - ayun * 2 + (ayun ? 0 : Math.sin(wk * 7) * 0.12), 0, air ? 0 : 0.1, gesit * cepat, dtDetik); lentur(asasin.tangan[0].rotation, lari ? -l * 0.8 : air ? 1.4 : 0.9, 0, air ? -0.35 : 0.1, 9 * cepat, dtDetik); pistol.visible = air;
      pertanda.visible = tapak.visible = !lari; tapak.scale.setScalar(tenang ? 1 : 1 + Math.sin(wk * 9) * 0.1);
      const m = peluru[a.jenis];
      if (m.visible && air) { // pancuran tersambung dari moncong pistol, lepas saat ujungnya hampir sampai
        const q = Math.max(0, a.p - (1 - (s.alfa ?? 1)) / a.terbang), jh = Math.hypot(hx, hz) || 1, fx = hx / jh, fz = hz / jh; pMoncong.set(ax + fx * 1.3 - fz * 0.3, 2.12, az + fz * 1.3 + fx * 0.3); pancurkan(m, Math.max(0, q - 0.8), q); if (s.dada > 0) akhirAir = 0.3;
      } else if (m.visible) {
        if (a.dari) {
          const q = Math.max(0, a.p - (1 - (s.alfa ?? 1)) / a.terbang), x0 = kX(a.dari.x), z0 = kZ(a.dari.y), y0 = 2.9, y1 = 2.32, taruh = (v, t) => v.set(x0 + (pos.v - x0) * t, y0 + (y1 - y0) * t + 4 * t * (1 - t) * a.lengkung, z0 + (DADA.z - z0) * t);
          taruh(pK, q); m.position.copy(pK); m.rotation.set(wk * 11, wk * 5, 0); m.visible = pK.y > 0.1;
        } else { m.position.set(ax + a.sisi * 0.1, 3.0, az + 0.15); m.rotation.set(0.3, 0, 0); }
      }
    }
    else lamaAsasin = 0;
    // sisa pancuran sesaat setelah kena: ekornya menyusul sampai ke kepala
    if (s.noda === 'air' && akhirAir > 0 && !(a && a.dari)) { peluru.air.visible = true; pancurkan(peluru.air, 0.2 + 0.78 * (1 - akhirAir / 0.3), 1); }
    // percikan saat kena
    if (s.kena !== kenaLalu) { if (s.kena > kenaLalu) { percikT = 1; percik.material.color.set(WARNA_BARANG[s.noda] || '#ffffff'); for (const b of butir) { b.p.set(pos.v + acak(-0.15, 0.15), 2.4 + acak(-0.1, 0.2), 0.2); b.v.set(acak(-2.6, 2.6), acak(0.8, 4.2), acak(-1.6, 3)); } } kenaLalu = s.kena; }
    if (percikT > 0) { percikT = Math.max(0, percikT - dtDetik * 1.25); butir.forEach((b, i) => { b.v.y -= 9 * dtDetik; b.p.addScaledVector(b.v, dtDetik); objB.position.copy(b.p); objB.rotation.set(0, 0, 0); objB.scale.setScalar(Math.min(1, percikT * 2.2) * (s.noda === 'sandal' ? (i % 4 ? 0 : 0.4) : s.noda === 'air' ? 0.6 : 0.8)); objB.updateMatrix(); percik.setMatrixAt(i, objB.matrix); }); objB.scale.setScalar(1); percik.instanceMatrix.needsUpdate = true; } percik.visible = percikT > 0;
  }

  // rentangkan pancuran air dari titik q0 sampai q1 di jalurnya (0 = moncong, 1 = kepala pejabat)
  function pancurkan(m, q0, q1) {
    const LENGKUNG = 0.5, taruh = (v, t) => v.set(pMoncong.x + (pos.v - pMoncong.x) * t, pMoncong.y + (2.32 - pMoncong.y) * t + 4 * t * (1 - t) * LENGKUNG, pMoncong.z + (DADA.z - 0.1 - pMoncong.z) * t);
    taruh(pK, q0); taruh(pL, Math.max(q1, q0 + 0.02)); m.position.copy(pK).add(pL).multiplyScalar(0.5); m.lookAt(pL); m.scale.z = Math.max(0.05, pK.distanceTo(pL) / PANJANG_AIR); m.userData.alir?.(wk, LENGKUNG * (q1 - q0) ** 2);
  }

  const mulus = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, objB = new THREE.Object3D();
  let fotoLagi = 2;
  beriBayang(demo); for (const n of npcTrotoar) beriBayang(n.g);
  // ===== Balai Warga: gedung tujuan di ujung perjalanan. Letak gerbangnya diatur totot.js (s.gerbang) =====
  const balai = balaiWarga(alat), DEPAN_BALAI = 36; balai.visible = false; beriBayang(balai); adegan.add(balai); // warga berkumpul 36 m di dalam gerbang
  let gerbangZ = null, hangat = 0;
  // pertigaan di depan gerbangnya: jalan utama berakhir di jalan melintang, jadi K 1 harus menyeberang dulu
  const simpang = pertigaan(alat, { kota: isiKota, pohon: POHON.trembesi }), { simpang: SIMPANG, henti: HENTI_K1, lajur: LINTASAN } = simpang.userData, JAGA_P = HENTI_K1 - 18; simpang.visible = false; adegan.add(simpang); // dua motor patwal berjaga 12 m dari gerbang, di tengah jalan melintang

  // Jalan yang dilewati pejabat dari pintu mobil ke depan, dalam meter dari tengah K 1. Daun pintunya membuka ke arah depan, jadi dia memutar lewat luarnya
  const TAPAK_X = 1.35, TAPAK_Z = 0.72, PAHA_P = 0.345 * pejabat.g.scale.y, BETIS_P = 0.435 * pejabat.g.scale.y, KAKI_P = PAHA_P + BETIS_P, rute = new THREE.CatmullRomCurve3([[TAPAK_X, TAPAK_Z], [1.82, 0.98], [2.16, 0.5], [2.12, -0.7], [1.88, -2.5], [1.42, -4.6], [0, PUSAT_Z]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), PANJANG_RUTE = rute.getLength();
  const gPintu = pegas(), titikR = new THREE.Vector3(), arahR = new THREE.Vector3(), jalanP = { s: 0, v: 0 };
  let akhirW = 0, layarAkhir = '', cx = 0, siapDemo = false, langkahP = 0; const halusD = { bicara: 0, mundur: 0, angguk: 0, lariA: 0 };
  const lembut = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }; // mulai dan berhenti lebih halus dari mulus()

  // Kaki dua ruas: panggul setinggi h dan sejauh dx di belakang telapaknya. Mengisi sudut pangkal paha dan lututnya.
  const tekukP = { paha: 0, lutut: 0 }, sudutDari = (c) => Math.acos(Math.min(1, Math.max(-1, c)));
  function tekukKaki(dx, h) {
    const j = Math.min(KAKI_P, Math.hypot(dx, h)); tekukP.lutut = sudutDari((PAHA_P ** 2 + BETIS_P ** 2 - j * j) / (2 * PAHA_P * BETIS_P)) - PI; tekukP.paha = Math.atan2(dx, h) + sudutDari((PAHA_P ** 2 + j * j - BETIS_P ** 2) / (2 * PAHA_P * j));
  }

  // Sikap badan waktu keluar dari pintu: panggul naik sambil maju ke atas telapak kaki yang sudah menapak, lututnya ikut meluruskan.
  // u = detik sejak pintunya mulai dibuka, 2,7 = sudah berdiri. Dijalankan mundur waktu masuk lagi.
  function poseTurun(u) {
    const geserK = lembut((u - 0.75) / 0.95), bangun = lembut((u - 1.55) / 1.15), mundurK = 0.5 * (1 - bangun), tinggiP = antara(0.58, KAKI_P, bangun); tekukKaki(mundurK, tinggiP);
    return { geserK, bangun, x: antara(0.38, TAPAK_X - mundurK, geserK), y: tinggiP - KAKI_P, z: antara(0.82, TAPAK_Z, geserK), paha: antara(1.4, tekukP.paha, geserK), lutut: antara(-1.3, tekukP.lutut, geserK), putar: (-PI / 2) * geserK, bungkuk: -0.62 * (1 - bangun) - Math.sin(PI * bangun) * 0.22 };
  }

  // Pejabat turun: menggeser badan ke pintu, menapak, berdiri, lalu berjalan ke depan mobil. u = detik sejak pintunya mulai dibuka
  function gambarTurun(u, dt, senang, bicara) {
    const buka = u < 0 ? 0 : u < 0.2 ? 0.07 : u < 3.7 ? 1 : 0; ayunkan(gPintu, buka, buka ? 4.4 : 4, buka ? 0.86 : 1, dt); // klik dulu, baru berayun
    bukaPintu(gPintu.x < 0.004 && !buka ? 0 : Math.min(1.04, Math.max(0, gPintu.x)));
    const P = pejabat; P.g.visible = u > 0.3; if (!P.g.visible) { jalanP.s = jalanP.v = langkahP = 0; P.g.rotation.y = 0; P.tangan.forEach((q) => q.rotation.set(0.5, 0, 0)); P.badan.rotation.x = -0.62; return false; }
    const D = poseTurun(u), { geserK, bangun } = D, lepas = PANJANG_RUTE - jalanP.s;
    if (u > 2.75) { jalanP.v = Math.max(0, Math.min(jalanP.v + 3.2 * dt, 2.35, Math.sqrt(2 * 2.4 * Math.max(0, lepas)), lepas * 5)); jalanP.s = Math.min(PANJANG_RUTE, jalanP.s + jalanP.v * dt); langkahP += (jalanP.v * dt * PI) / 0.74; }
    const jalan = jalanP.s > 0.01, sampai = lepas < 0.05, laju = Math.min(1, jalanP.v / 1.7);
    let px = D.x, pz = D.z, py = D.y;
    if (jalan) { rute.getPointAt(jalanP.s / PANJANG_RUTE, titikR); rute.getTangentAt(Math.min(0.999, jalanP.s / PANJANG_RUTE), arahR); px = titikR.x; pz = titikR.z; py = 0; }
    const ayun = Math.sin(langkahP) * 0.52 * laju; P.g.position.set(px, py + Math.abs(Math.cos(langkahP)) * 0.028 * laju, pz - PUSAT_Z);
    const tuju = jalan && !sampai ? Math.atan2(-arahR.x, -arahR.z) : sampai ? PI + 0.42 + Math.sin(akhirW * 0.9) * 0.35 : D.putar; if (jalan) hadap(P.g, tuju, sampai ? 3.4 : 5, dt); else P.g.rotation.y = tuju;
    if (jalan) P.kaki.forEach((q, i) => melangkah(q, P.lutut[i], langkahP + i * PI, 0.52 * laju)); else P.kaki.forEach((q, i) => { q.rotation.x = D.paha; P.lutut[i].rotation.x = D.lutut; });
    const [kiri, kanan] = P.tangan;
    if (!sampai) { // duduk membungkuk, bangkit dengan badan condong, lalu tegak; lengannya berayun waktu berjalan
      const bungkuk = D.bungkuk - 0.05 * laju; if (jalan) susul(P.badan.rotation, 'x', bungkuk, 6, dt); else P.badan.rotation.x = bungkuk; susul(P.badan.rotation, 'y', ayun * 0.12, 12, dt);
      const rapi = bangun > 0.8 && !jalan ? 1 : 0; // merapikan jas sebentar
      lentur(kiri.rotation, jalan ? -ayun * 0.75 : rapi ? 0.75 : antara(0.55, 0.1, bangun), 0, rapi ? 0.4 : 0, 9, dt); lentur(kanan.rotation, jalan ? ayun * 0.75 : rapi ? 0.75 : antara(0.85, 0.1, bangun), 0, rapi ? -0.4 : 0, 9, dt);
    } else if (senang) { lentur(P.badan.rotation, 0, 0, 0, 5, dt); lentur(kiri.rotation, 0.1, 0, 0.1, 6, dt); lentur(kanan.rotation, bicara ? 1.25 + Math.sin(akhirW * 3.4) * 0.18 : 2.7, 0, bicara ? -0.1 : Math.sin(akhirW * 7) * 0.3, 7, dt); }
    else { // menenangkan warga; saat minta maaf, kedua tangan dirapatkan dan menunduk
      lentur(P.badan.rotation, bicara ? -0.24 : 0, 0, 0, 4.5, dt);
      P.tangan.forEach((q, i) => { const m = i ? 1 : -1; lentur(q.rotation, bicara ? 1.35 : 0.95 + Math.sin(akhirW * 4 + i) * 0.14, 0, bicara ? -m * 0.42 : m * 0.28, 6, dt); });
    }
    return true;
  }

  function gambarDemo(s, dt) {
    const akhir = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', masuk = s.tiba > 0 && gerbangZ !== null; dt = Math.min(dt, 50) / 1000 * bantu.tempo;
    if (!akhir && (!masuk || gerbangZ < -100)) { if (siapDemo) { siapDemo = false; layarAkhir = ''; demo.visible = false; bukaPintu(0); gPintu.x = gPintu.v = akhirW = 0; pejabat.g.visible = false; } hangat = Math.max(0, hangat - dt * 60); return; }
    const senang = s.tiba > 0;
    if (!siapDemo) {
      maaf.bereskan(); demo.add(pejabat.g); siapDemo = true; demo.visible = true; cx = senang ? 0 : pos.v; akhirW = 0; pejabat.g.visible = false;
      warga.forEach((w, i) => { // menyambut: berbaris di kiri dan kanan jalan masuk. protes: datang dari balik pohon
        const a = w.tx < 0 ? -1 : 1, urut = warga.filter((q, n) => n < i && Math.sign(q.tx || 1) === a).length;
        if (senang) { w.x = a * (4.1 + (urut % 2) * 1 + acak(-0.12, 0.12)); w.z = 4.6 - urut * 1.12 + acak(-0.15, 0.15); } else { w.x = a * acak(10.6, 13.6) - cx; w.z = w.tz + acak(-8, 4); }
        w.v = w.fl = 0; w.g.rotation.y = a * PI / 2; if (w.kertas) w.kertas.material = POSTER[senang ? 'SAMPAI' : 'GAMEOVER'][w.nomor % 4];
      });
    }
    demo.position.set(cx, 0, senang ? gerbangZ - DEPAN_BALAI : PUSAT_Z); if (akhir) { layarAkhir = s.screen; akhirW += dt; }
    const t = akhirW, bicara = s.celoteh.some((c) => c.siapa === 'pejabat'), turun = akhir && gambarTurun(t - (senang ? 0.7 : 2.6), dt, senang, bicara), P = pejabat.g.position; const bicaraH = susul(halusD, 'bicara', bicara ? 1 : 0, 3, dt);
    const penjara = akhir && s.alasanAkhir === 'penjara' && t > 5.0;
    selPenjara.visible = penjara;
    if (penjara) {
      const turunSel = lembut((t - 5.0) / 0.85);
      selPenjara.position.set(P.x, (1 - turunSel) * 4.5, P.z);
    }
    // warga: berlari dari pinggir atau dari barisannya, lalu berdiri mengelilingi pejabatnya
    warga.forEach((w, i) => {
      const mulai = akhir && t > w.tunda * (senang ? 0.8 : 1) + (senang ? 0.5 : 0.15), sampai = mulai ? Math.hypot(w.tx - w.x, w.tz - w.z) : 0, maks = senang ? 2.6 : 5.2;
      w.v = Math.max(0, susul(w, 'v', sampai > 0.04 ? Math.min(maks, sampai * 2.6 + 0.12) : 0, 5, dt)); if (sampai > 0.001) { const v = Math.min(sampai, w.v * dt); w.x += ((w.tx - w.x) / sampai) * v; w.z += ((w.tz - w.z) / sampai) * v; }
      const r = Math.min(1, w.v / (maks * 0.75)), lari = sampai > 0.45, kx = lari ? w.tx : turun ? P.x : 0.8, kz = lari ? w.tz : turun ? P.z : akhir ? 5 : -demo.position.z; // menghadap mobilnya dulu, lalu mengikuti pejabatnya
      hadap(w.g, Math.atan2(-(kx - w.x), -(kz - w.z)), 6, dt); w.fl += (w.v * dt * PI) / (senang ? 0.62 : 0.95);
      const besar = (senang ? 0.5 : 0.8) * r, l = Math.sin(w.fl + w.fase) * besar; for (let q = 0; q < 2; q++) melangkah(w.kaki[q], w.lutut[q], w.fl + w.fase + q * PI, besar); w.berdiri(r < 0.015);
      const semangat = 1 - 0.65 * bicaraH, sorak = Math.sin(wk * 6 + w.fase), loncat = Math.abs(Math.sin(w.fl + w.fase)) * 0.05 * r + (1 - r) * Math.max(0, sorak) ** 2 * (senang ? 0.1 : 0.05) * semangat; // bertumpu di ujung kaki, bukan loncat mendadak
      w.g.position.set(w.x, loncat, w.z); const f = w.fase + wk, [ki, ka] = w.tangan;
      const pose = (q, n, x, z) => { const h = w.lengan[n]; h.set(x, 0, z); lentur(q.rotation, h.x, 0, h.z, 6, dt); };
      if (w.poster) w.tangan.forEach((q, a) => pose(q, a, 2.75, a ? -0.28 : 0.28));
      else if (r > 0.35) { pose(ki, 0, -l * 0.8, 0); pose(ka, 1, l * 0.8, 0); }
      else if (senang) { const angkat = 1 - 0.55 * bicaraH, dua = i % 3 !== 1; pose(ki, 0, dua ? 2.45 * angkat + Math.sin(f * 6) * 0.2 : 0.15, dua ? 0.2 : 0); pose(ka, 1, 2.55 * angkat + Math.sin(f * 6 + 0.8) * 0.12, -0.2 + Math.sin(f * 8) * 0.2 * angkat); }
      else { pose(ki, 0, 0.15, 0); pose(ka, 1, (i % 3 ? 2.45 + Math.sin(f * 7) * 0.42 : 1.35 + Math.sin(f * 5) * 0.15) * (0.35 + 0.65 * semangat), 0); } // mengepal atau menunjuk
      if (w.poster) { w.poster.position.set(w.x, loncat + Math.sin(f * 5) * 0.05, w.z); hadap(w.poster, senang && !akhir ? (w.tx < 0 ? 0.75 : -0.75) : 0.42, 3, dt); w.poster.rotation.z = Math.sin(f * 3) * 0.06; }
      objB.position.set(w.x, senang ? 0.07 : 0.03, w.z); objB.updateMatrix(); bayangOrang.setMatrixAt(i, objB.matrix);
    });
    objB.position.set(P.x, turun ? (senang ? 0.07 : 0.03) : -5, P.z); objB.updateMatrix(); bayangOrang.setMatrixAt(warga.length, objB.matrix); bayangOrang.instanceMatrix.needsUpdate = true;
    // cahaya hangat di titik kumpul supaya jelas juga saat malam
    hangat = dekati(hangat, 70, akhir ? 1.6 : 0.8, dt); cahaya.color.set('#ffd9a8'); cahaya.intensity = hangat; cahaya.position.set(cx + 2, 5, demo.position.z + 3);
  }

  const LAJUR = [trotoar(alat), buatKerb(alat), rumput(alat), pelataran(alat)], LAMPU = lampuJalan(alat);
  const uSorot = { value: 0 }, bahanKerucut = bahanSorotKabut(uSorot), geoKerucut = new THREE.CylinderGeometry(0.22, 3.4, 6.2, 20, 1, true).translate(0, -3.1, 0), kerucut = [];
  // sorot lampu depan yang tampak di udara malam
  const geoSinar = new THREE.CylinderGeometry(0.1, 1.15, 9, 14, 1, true).translate(0, -4.5, 0).rotateX(PI / 2 - 0.045), sinarDepan = [[vip, 0.72, 0.72, -2.55, 2], [patwal[0], 0, 0.95, -0.95, 1], [patwal[1], 0, 0.95, -0.95, 1]].map(([m, x, y, z, n]) => { const q = new THREE.InstancedMesh(geoSinar, bahanKerucut, n); for (let i = 0; i < n; i++) q.setMatrixAt(i, new THREE.Matrix4().makeTranslation(n > 1 ? (i ? x : -x) : 0, y, z)); q.renderOrder = 5; m.add(q); return q; });
  const berkas = buatBerkas(nilaiLangit.uSunDir); adegan.add(berkas.mesh);
  // lampu jalan: pendar dan genangan cahayanya makin terang saat malam
  const bahanPendar = new THREE.SpriteMaterial({ map: pijarTex, color: '#ffcf8f', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  const bahanGenang = new THREE.MeshBasicMaterial({ map: pijarTex, color: '#ffbd70', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), geoGenang = new THREE.PlaneGeometry(19, 25).rotateX(-PI / 2);
  const o = new THREE.Object3D();
  const banyak = (geo, mat, daftar, miring = 0) => { const m = new THREE.InstancedMesh(geo, mat, daftar.length); daftar.forEach(([x, y, z, sx = 1, sy = sx, sz = sx, ry = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); if (miring) { o.rotation.x = Math.sin(ry * 7) * miring; o.rotation.z = Math.cos(ry * 5) * miring; } o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); o.rotation.set(0, 0, 0); return m; };

  const bekukan = (g) => g.children.forEach((c) => { c.updateMatrix(); c.matrixAutoUpdate = false; }); // bagian yang tidak bergerak sendiri
  const warnaT = new THREE.Color(), warnai = (m, n, beda, bunga = 0) => { for (let i = 0; i < n; i++) { const k = acak(1 - beda, 1 + beda); if (Math.random() < bunga) warnaT.setRGB(...pilih([[1.5, 0.62, 0.95], [1.5, 1.1, 0.5], [1.45, 0.7, 0.55]])); else warnaT.setRGB(k * acak(0.94, 1.12), k, k * acak(0.85, 1.05)); m.setColorAt(i, warnaT); } }, semakB = [];
  const pepohonan = []; // supaya preset Rendah bisa menggambar lebih sedikit
  const rumpunB = [], pendarL = [], gugurB = [], permukaanB = []; // rumpun rumput dan daun gugur per potongan, dan tanah yang bahannya diganti di preset Rendah
  const potongan = Array.from({ length: JUMLAH }, (_, n) => {
    const g = new THREE.Group(); g.userData.jauhC = []; // jauhC = benda yang tidak perlu dicerminkan kalau potongannya sudah jauh
    const pTrembesi = [], pAngsana = [], pPalem = [];
    const ti = [], la = [], gn = [];
    for (const { geo, bahan } of LAJUR) { const m = new THREE.Mesh(geo, bahan); m.receiveShadow = true; m.layers.set(1); g.add(m); if (bahan.userData.ringan) permukaanB.push({ m, penuh: bahan, ringan: bahan.userData.ringan }); }

    for (const a of [-1, 1]) {
      // NPC orang di trotoar: 1 memfoto, 1 acuh, 1 jalan sambil dengerin musik per sisi per potongan
      const peranSisi = ['foto', 'acuh', 'musik'];
      for (let i = 0; i < peranSisi.length; i++) {
        const zNpc = -POTONG / 2 + 8 + i * 19 + acak(-4, 4);
        g.add(buatNpcTrotoar(peranSisi[i], a, zNpc));
      }

      // Pohon tropis di x = 11.8 .. 14.0
      for (let i = 0; i < 6; i++) {
        const x = a * (BAHU + acak(4.6, 6.8));
        const z = -POTONG / 2 + 5 + i * 10 + acak(-2, 2);
        const ry = acak(0, PI * 2);
        const u = acak(0.82, 1.18);
        const rPohon = Math.random();
        if (rPohon < 0.42) pTrembesi.push([x, 0.1, z, u, u * acak(0.92, 1.1), u, ry]);
        else if (rPohon < 0.76) pAngsana.push([x, 0.1, z, u, u * acak(0.95, 1.15), u, ry]);
        else pPalem.push([x, 0.1, z, u * 0.95, u * acak(0.9, 1.18), u * 0.95, ry]);
      }

      // Lampu jalan
      for (let i = 0; i < 2; i++) {
        const z = -POTONG / 2 + 15 + i * 30;
        ti.push([a * (BAHU + 0.7), 0, z, 1, 1, 1, a > 0 ? 0 : PI]); la.push([a * (BAHU - 1), 6.35, z]);
        const p = new THREE.Sprite(bahanPendar); p.scale.setScalar(3.6); pendarL.push(p); p.position.set(a * (BAHU - 1), 6.2, z); g.add(p); gn.push([a * (BAHU - 1.6), 0.18, z]);
      }
    }

    for (const [p, daftar] of [[POHON.trembesi, pTrembesi], [POHON.angsana, pAngsana], [POHON.palem, pPalem]]) if (daftar.length) { daftar.sort(() => Math.random() - 0.5); for (const m of [banyak(p.batang, p.bahanBatang, daftar, 0.045), banyak(p.daun, p.bahanDaun, daftar, 0.045)]) { m.userData.penuh = daftar.length; pepohonan.push(m); g.userData.jauhC.push(m); g.add(m); if (m.material === p.bahanDaun) warnai(m, daftar.length, 0.16); } }
    { // rumpun rumput: lebih rapat di dekat trotoar, ukuran dan warnanya diacak
      const d = []; for (const a of [-1, 1]) for (let i = 0; i < 230; i++) { const u = acak(0.65, 1.35); d.push([a * (BAHU + 3.5 + 4.8 * Math.pow(Math.random(), 1.35)), 0.13, acak(-POTONG / 2, POTONG / 2), u, u * acak(0.75, 1.5), u, acak(-0.7, 0.7)]); }
      const m = banyak(LAJUR[2].rumpun, LAJUR[2].bahanRumpun, d); warnai(m, d.length, 0.24, 0.03); m.receiveShadow = true; m.layers.set(1); rumpunB.push(m); g.add(m);
      // daun gugur: menumpuk di trotoar dekat pohon dan terseret ke pinggir aspal
      const e = []; for (const a of [-1, 1]) for (let i = 0; i < 70; i++) { const jalanan = i % 5 === 0, u = acak(0.7, 1.4); e.push([a * (jalanan ? BAHU - Math.pow(Math.random(), 2.2) * 2.6 - 0.1 : BAHU + 0.3 + 3.1 * Math.pow(Math.random(), 0.6)), jalanan ? 0.02 : 0.17, acak(-POTONG / 2, POTONG / 2), u, u, u, acak(0, 6.3)]); }
      const f = banyak(GUGUR.daun, GUGUR.bahan, e); for (let i = 0; i < e.length; i++) { warnaT.setRGB(...pilih([[1.0, 0.62, 0.2], [0.85, 0.45, 0.16], [0.62, 0.66, 0.24], [0.7, 0.5, 0.28]])); f.setColorAt(i, warnaT); } f.receiveShadow = true; f.layers.set(1); gugurB.push(f); g.add(f);
    }
    { // semak di antara pohon, sebagian berbunga
      const d = []; for (const a of [-1, 1]) for (let i = 0; i < 9; i++) { const u = acak(0.7, 1.25); d.push([a * (BAHU + acak(4.3, 7.6)), 0.12, -POTONG / 2 + 3 + i * 6.6 + acak(-2, 2), u, u * acak(0.8, 1.2), u, acak(0, 6)]); }
      const m = banyak(SEMAK.daun, SEMAK.bahanDaun, d); warnai(m, d.length, 0.2, 0.28); m.layers.set(1); semakB.push(m); g.add(m);
    }
    const tg = banyak(LAMPU.rangka, LAMPU.bahanRangka, ti), gc = banyak(geoGenang, bahanGenang, gn); gc.layers.set(1); g.userData.jauhC.push(tg); g.add(tg, banyak(LAMPU.lampu, LAMPU.bahanLampu, ti), gc); const kc = banyak(geoKerucut, bahanKerucut, la); kc.visible = false; kerucut.push(kc); g.userData.jauhC.push(kc); g.add(kc);

    g.userData.perabot = perabotJalan(alat); g.userData.perabot.traverse((c) => c.layers.set(1)); g.add(...isiKota(POTONG), g.userData.perabot);

    if (n % 2 === 0) g.add(papanJalan(alat, { nomor: n / 2 }));
    for (const c of g.children) if (!npcTrotoar.some((q) => q.g === c)) { c.updateMatrix(); c.matrixAutoUpdate = false; }
    g.traverse((c) => { if (c.isInstancedMesh && c.material !== bahanKerucut && c.material !== bahanGenang && c.material !== LAMPU.bahanLampu && c.material !== SEMAK.bahanDaun && c.material !== LAJUR[2].bahanRumpun && c.material !== GUGUR.bahan) c.castShadow = true; });
    g.userData.nomor = n; g.position.z = 15 - n * POTONG; adegan.add(g); return g;
  });

  simpang.traverse((m) => { const ringan = m.material?.userData.ringan; if (ringan) permukaanB.push({ m, penuh: m.material, ringan }); });

  // ===== 2 Persimpangan Lampu Merah di tengah rute (pertigaan kiri/kanan & perempatan) =====
  const SIMPANG_TENGAH = {
    'pertigaan-kanan': simpangJalan(alat, { jenis: 'pertigaan-kanan', kota: isiKota, pohon: POHON.trembesi, lampu: LAMPU, namaJalan: 'JL. MERDEKA', arahKanan: 'Stasiun', arahLurus: 'Balai Warga' }),
    'pertigaan-kiri': simpangJalan(alat, { jenis: 'pertigaan-kiri', kota: isiKota, pohon: POHON.trembesi, lampu: LAMPU, namaJalan: 'JL. MERDEKA', arahKiri: 'Pasar Baru', arahLurus: 'Balai Warga' }),
    perempatan: simpangJalan(alat, { jenis: 'perempatan', kota: isiKota, pohon: POHON.trembesi, lampu: LAMPU, namaJalan: 'JL. DIPONEGORO', arahKiri: 'Alun-Alun', arahKanan: 'Kantor Pos', arahLurus: 'Balai Warga' }),
  };
  for (const m of Object.values(SIMPANG_TENGAH)) { m.visible = false; adegan.add(m); }
  for (const sM of Object.values(SIMPANG_TENGAH)) sM.traverse((m) => { const ringan = m.material?.userData.ringan; if (ringan) permukaanB.push({ m, penuh: m.material, ringan }); });
  const wargaSimpang = [11, 24, 37, 52].map((nomor) => { const w = buatWarga(alat, { nomor }); w.g.visible = false; w.berdiri(true); adegan.add(w.g); return w; });
  const penyeberangSimpang = [12, 27, 43, 58].map((nomor) => { const w = buatWarga(alat, { nomor }); w.g.visible = false; w.berdiri(true); adegan.add(w.g); return w; });
  const lemparMobilMesh = Object.fromEntries(Object.entries({ telur, tomat, sandal }).map(([n, buat]) => { const m = buat(alat); m.visible = false; adegan.add(m); return [n, m]; }));
  const lemparPool = [0, 1, 2].map(() => ({ telur: lemparMobilMesh.telur.clone(), tomat: lemparMobilMesh.tomat.clone(), sandal: lemparMobilMesh.sandal.clone() }));
  for (const p of lemparPool) for (const m of Object.values(p)) { m.visible = false; adegan.add(m); }
  const percikM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.08, 0), std('#ffffff', 0.45), 24);
  percikM.frustumCulled = false; percikM.visible = false; adegan.add(percikM);
  const butirM = Array.from({ length: 24 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() }));
  let percikMT = 0, lecetLalu = -1, nodaLalu = '';

  // garis angin saat sirine
  const angin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 5), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), 34); angin.frustumCulled = false;
  const titik = Array.from({ length: 34 }, () => ({ x: pilih([-1, 1]) * acak(3.5, 9), y: acak(0.6, 6), z: acak(-80, 10) })); adegan.add(angin);

  // ===== lalu lintas: tiap kendaraan punya model modern sendiri =====
  // Model yang tidak dipakai masuk garasi dan dipakai lagi, misalnya waktu main ulang atau waktu muatan truknya berganti.
  const TINGGI = { orang: 2.1, atap: 3.2, asasin: 3.2, truk: 3, angkot: 2.5, motor: 2.4, mobil: 2 }; // letak balon ucapan
  const model = new Map(), garasi = []; let laluL = null;
  const parkirkan = (k) => { const m = model.get(k); m.visible = false; garasi.push(m); model.delete(k); };
  function ambil(k) {
    const kunci = k.jenis + (k.muatan ?? ''), ada = model.get(k); if (ada?.userData.kunci === kunci) return ada;
    if (ada) parkirkan(k); const i = garasi.findIndex((q) => q.userData.kunci === kunci), m = i < 0 ? rakit(k.jenis, k.muatan) : garasi.splice(i, 1)[0];
    model.set(k, m); m.rotation.set(0, 0, 0); Object.assign(m.userData, { kunci, muncul: 0, zL: undefined, goyang: pegas(), marah: pegas() }); m.userData.tanda.visible = false; return m;
  }
  // Bentuk contohnya dibuat sekali di awal, lalu dipakai bersama lewat armada3d.js. Motor dan mobil dibuat beberapa supaya pengendara dan modelnya beragam.
  const armada = buatArmada(alat, { adegan, bahanSorot: bahanSorotNpc, bahanEkor });
  for (const [jenisK, banyak, muatan] of [['mobil', 7], ['motor', 8], ['angkot', 3], ['truk', 1, 'sawit'], ['truk', 1, 'koperasi'], ['truk', 2, 'ekspedisi']]) for (let i = 0; i < banyak; i++) {
    const jenis = LALU_LINTAS[jenisK]; armada.contoh(jenisK + (muatan ?? ''), jenis.buat(alat, jenis.warna[i % jenis.warna.length], muatan), { ujung: jenis.ujung, motor: jenisK === 'motor', warna: jenisK === 'truk' ? null : jenis.warna });
  }
  armada.siapkan(); armada.kilap.forEach(catatKilap);
  function rakit(jenisK, muatan) {
    const m = armada.baru(jenisK + (muatan ?? '')); bekukan(m); beriBayang(m);
    const tanda = m.userData.tanda = buatTanda(alat); tanda.visible = false; tanda.position.set(jenisK === 'motor' ? 0.85 : 1.5, (TINGGI[jenisK] ?? 2) - 0.55, 0.4); m.add(tanda); return m;
  }
  for (const [j, muatan] of [['angkot'], ['truk', 'sawit'], ['truk', 'koperasi'], ['truk', 'ekspedisi']]) { const m = rakit(j, muatan); m.visible = false; m.userData.kunci = j + (muatan ?? ''); garasi.push(m); } // bagian bergambarnya ikut disiapkan waktu memuat

  function tampilLintas(slot, q, tampil, mx, mz, s, dt) {
    const { m, goyang, marah: pMarah } = slot;
    m.visible = tampil;
    if (!tampil) return;
    if (q.oleng) { goyang.v -= q.oleng * (q.jenis === 'motor' ? 1.5 : 0.95); q.oleng = 0; }
    m.rotation.set(0, q.ry, ayunkan(goyang, 0, 9.5, 0.17, dt));
    const sedangMarah = (q.marah || 0) > s.tick && s.screen === 'PLAYING';
    const b = ayunkan(pMarah, sedangMarah ? 1 : 0, 13, sedangMarah ? 0.42 : 1, dt);
    const tanda = m.userData.tanda;
    tanda.visible = b > 0.02;
    if (tanda.visible) tanda.scale.setScalar(Math.max(0.01, b) * (q.jenis === 'motor' ? 0.8 : 1.05) * (tenang ? 1 : 1 + Math.sin(wk * 8) * 0.09));
    m.position.set(mx, 0.02, mz);
  }

  // ===== kendaraan yang melintas di pertigaan akhir: disinkronkan dengan s.lintasAkhir =====
  const melintas = LINTASAN.map((l, n) => ({ ...l, isi: (n ? ['mobil', 'motor', 'mobil'] : ['angkot', 'mobil', 'motor']).map((j) => { const m = rakit(j); m.visible = false; return { m, goyang: pegas(), marah: pegas() }; }) })); let hijauL = false;
  function gambarLintas(s, dt, halus) {
    const ada = simpang.visible && gerbangZ > -240, sumber = s.lintasAkhir ?? [];
    if (!ada || !sumber.length) { for (const l of melintas) for (const q of l.isi) q.m.visible = false; return; }
    melintas.forEach((l, n) => {
      const sL = sumber[n]; if (!sL) return;
      l.isi.forEach((slot, i) => {
        const q = sL.isi[i];
        if (!q) { slot.m.visible = false; return; }
        const mx = kX(halus(q.xl, q.x)), mz = gerbangZ + q.zm;
        tampilLintas(slot, q, Math.abs(q.xm) < 120, mx, mz, s, dt);
      });
    });
  }

  // ===== kendaraan melintang & belok serta pejalan kaki di persimpangan lampu merah =====
  const kendaraanSimpang = Array.from({ length: 4 }, (_, i) => {
    const m = rakit(['mobil', 'angkot', 'motor', 'mobil'][i]);
    m.visible = false;
    return { m, goyang: pegas(), marah: pegas() };
  });
  function gambarSimpangTengah(s, dt, gulirKini, halus) {
    for (const m of Object.values(SIMPANG_TENGAH)) m.visible = false;
    for (const w of wargaSimpang) w.g.visible = false;
    for (const w of penyeberangSimpang) w.g.visible = false;
    const aktifZ = [];
    let simpangDekat = null, szDekat = 0;
    for (const cp of s.lampuList ?? []) {
      const sz = -(cp.gulir - gulirKini) / 10;
      const m = SIMPANG_TENGAH[cp.jenis];
      if (!m || sz < -240 || sz > 75) continue;
      m.visible = true; m.position.z = sz; m.userData.lampu(cp.warna);
      aktifZ.push(sz);
      if (!simpangDekat || Math.abs(sz) < Math.abs(szDekat)) { simpangDekat = cp; szDekat = sz; }
    }
    if (!simpangDekat || szDekat < -160 || szDekat > 60) {
      for (const q of kendaraanSimpang) q.m.visible = false;
      return aktifZ;
    }
    const mSimpang = SIMPANG_TENGAH[simpangDekat.jenis], { titikWarga } = mSimpang.userData;
    const merah = simpangDekat.warna === 'merah';

    // kendaraan melintang & belok (disinkronkan dengan cp.lintasSimpang agar bisa ditabrak/disenggol)
    const daftarLintas = simpangDekat.lintasSimpang ?? [];
    kendaraanSimpang.forEach((slot, i) => {
      const q = daftarLintas[i];
      if (!q) { slot.m.visible = false; return; }
      const mx = kX(halus(q.xl, q.x)), mz = szDekat + q.zm;
      const tampil = simpangDekat.jenis === 'perempatan'
        ? Math.abs(q.xm) < 74
        : Math.abs(q.xm) < 88 && mz > szDekat - 54;
      tampilLintas(slot, q, tampil, mx, mz, s, dt);
    });

    // pejalan kaki penyeberang zebra cross (bisa tersenggol jika pejabat menerobos)
    const daftarPenyeberang = simpangDekat.penyeberang ?? [];
    penyeberangSimpang.forEach((w, i) => {
      const p = daftarPenyeberang[i];
      if (!p) { w.g.visible = false; return; }
      w.g.visible = true;
      const px = kX(halus(p.xl, p.x)), pz = szDekat + p.dz / 10;
      const jalan = !p.kesenggol && !p.selesai && Math.abs(p.x - p.xl) > 0.02;
      w.g.position.set(px, 0.03, pz);
      if (p.kesenggol) {
        w.berdiri(false);
        const sempoyong = Math.min(0.88, p.jatuhT * 0.095);
        w.g.rotation.z = -p.arahKena * sempoyong;
        hadap(w.g, p.arahKena > 0 ? PI / 2 : -PI / 2, 10, dt);
        w.langkah = (w.langkah ?? 0) + 11 * dt;
        melangkah(w.kaki[0], w.lutut[0], w.langkah, 0.35);
        melangkah(w.kaki[1], w.lutut[1], w.langkah + PI, 0.35);
        const ayun = Math.sin(wk * 14 + i);
        lentur(w.tangan[0].rotation, 1.8 + ayun * 0.5, 0, -0.35, 14, dt);
        lentur(w.tangan[1].rotation, 2.1 - ayun * 0.5, 0, 0.35, 14, dt);
        w.badan.position.y = 0; w.badan.rotation.set(0.12, 0, 0);
      } else if (jalan) {
        w.berdiri(false);
        w.g.rotation.z = 0;
        hadap(w.g, p.arah > 0 ? -PI / 2 : PI / 2, 8, dt);
        w.langkah = (w.langkah ?? i * 1.3) + 6.2 * dt;
        const besar = 0.48, ayunK = Math.sin(w.langkah) * besar;
        melangkah(w.kaki[0], w.lutut[0], w.langkah, besar);
        melangkah(w.kaki[1], w.lutut[1], w.langkah + PI, besar);
        w.tangan[0].rotation.set(-ayunK * 0.65, 0, -0.06);
        w.tangan[1].rotation.set(ayunK * 0.65, 0, 0.06);
        w.badan.position.y = Math.abs(Math.sin(w.langkah)) * 0.028;
        w.badan.rotation.set(0.05, ayunK * 0.08, 0);
      } else {
        w.berdiri(true);
        w.g.rotation.z = 0;
        const lirik = tenang ? 0 : Math.sin(wk * 0.7 + i * 2.1) * 0.14;
        hadap(w.g, (p.x < 120 ? -PI / 2 : PI / 2) + lirik, 4, dt);
        const santai = tenang ? 0 : Math.sin(wk * 1.4 + i * 1.7);
        lentur(w.tangan[0].rotation, 0.08 + santai * 0.04, 0, -0.08, 6, dt);
        lentur(w.tangan[1].rotation, i % 2 ? 0.34 + santai * 0.05 : 0.1 - santai * 0.04, 0, i % 2 ? 0.12 : 0.08, 6, dt);
        w.badan.position.y = Math.sin(wk * 1.8 + i) * 0.004;
        w.badan.rotation.set(0.02, santai * 0.04, Math.sin(wk * 1.1 + i * 2.3) * 0.018);
      }
    });

    // warga di sudut simpang: berdiri santai alami, atau marah melambai & melempar jika diterobos
    wargaSimpang.forEach((w, i) => {
      const [wx, wz, sisi] = titikWarga[i];
      w.g.visible = true;
      const marah = simpangDekat.terobos;
      const loncat = marah && !tenang ? Math.abs(Math.sin(wk * 9 + i)) * 0.07 : 0;
      w.g.position.set(wx, 0.16 + loncat, szDekat + wz);
      const lirik = !marah && !tenang ? Math.sin(wk * 0.65 + i * 1.9) * 0.18 : 0;
      const targetRy = (marah ? Math.atan2(-(pos.v - wx), -(0 - (szDekat + wz))) : -sisi * (PI / 2 + 0.45)) + lirik;
      hadap(w.g, targetRy, 7, dt);
      if (marah) {
        const ayun = Math.sin(wk * 12 + i * 1.4);
        lentur(w.tangan[0].rotation, 0.35, 0, -0.35, 10, dt);
        lentur(w.tangan[1].rotation, 2.3 + ayun * 0.45, 0, 0.12, 12, dt);
        w.badan.rotation.set(0.08, 0, 0);
      } else {
        const santai = tenang ? 0 : Math.sin(wk * 1.3 + i * 1.5);
        lentur(w.tangan[0].rotation, 0.08 + santai * 0.04, 0, -0.09, 6, dt);
        lentur(w.tangan[1].rotation, i % 2 ? 0.36 + santai * 0.05 : 0.12 - santai * 0.04, 0, i % 2 ? 0.14 : 0.08, 6, dt);
        w.badan.rotation.set(0.02, santai * 0.05, Math.sin(wk * 1.0 + i * 2.1) * 0.02);
      }
    });

    return aktifZ;
  }
  function gambarLemparan(s) {
    for (const p of lemparPool) for (const m of Object.values(p)) m.visible = false;
    for (let i = 0; i < (s.lemparMobil?.length ?? 0) && i < lemparPool.length; i++) {
      const q = s.lemparMobil[i];
      if (q.t < 0 || q.t > q.dur) continue;
      const mesh = lemparPool[i][q.jenis]; if (!mesh) continue;
      const t = q.t / q.dur, x0 = kX(q.x0), z0 = kZ(q.y0);
      const x1 = pos.v + q.sisi * 0.32, y1 = 1.02, z1 = -1.3 + i * 0.25;
      mesh.visible = true;
      mesh.position.set(x0 + (x1 - x0) * t, 1.55 + (y1 - 1.55) * t + 4 * t * (1 - t) * 1.35, z0 + (z1 - z0) * t);
      mesh.rotation.set(wk * 12 + i, wk * 7, i);
    }
  }

  // ===== yang kesenggol turun, pejabatnya minta maaf (maaf3d.js) =====
  const pos = { v: 0, k: 0, p: [0, 0] }, maaf = buatMaaf(alat, { adegan, pejabat, bukaPintu, bukaSopir: armada.pintu, rakit, model, pos, pakai: { susul, lentur, hadap, melangkah, mulus, lembut, ayunkan, pegas, poseTurun, tekukKaki, tekukP, KAKI: KAKI_P, tapak: [TAPAK_X, TAPAK_Z] } });

  // ===== petir energi =====
  const petir = Array.from({ length: 4 }, () => { const p = buatPetir(alat); p.g.visible = false; adegan.add(p.g); return p; });
  const ledak = pijar('#ffd45e', 1, 0); adegan.add(ledak); let ledakT = 0, pacuLalu = 0;

  // ===== balon protes warga (elemen HTML, supaya tulisannya tajam) =====
  const wadah = document.createElement('div'); wadah.className = 'celoteh'; wadah.setAttribute('aria-hidden', 'true'); canvas.parentElement?.append(wadah);
  let pil = null; // letak pesan di tengah atas, supaya balon tidak menutupinya
  let dtBalon = 0; const balon = new Map(), v3 = new THREE.Vector3();
  function gambarBalon(s) {
    if (!balon.size && !s.celoteh.length) return;
    const ada = new Set(s.screen === 'MENU' ? [] : s.celoteh);
    for (const [c, el] of balon) if (!ada.has(c)) { el.remove(); balon.delete(c); }
    if (!s.teksT) pil = null; else if (!pil || pil.teks !== s.teks || ++pil.n % 12 === 0) { const e = canvas.parentElement.querySelector('.pentas__teks'); pil = e && { teks: e.textContent === s.teks ? s.teks : '', n: 0, x: e.offsetLeft, y: e.offsetTop, l: e.offsetWidth, h: e.offsetHeight }; }
    const petak = [];
    for (const c of ada) {
      let el = balon.get(c); if (!el) { el = document.createElement('p'); el.textContent = c.teks; el.className = c.baik ? 'baik' : c.siapa && c.siapa !== 'warga' ? c.siapa : ''; if (c.siapa === 'awas') el.insertAdjacentHTML('afterbegin', '<svg class="icon"><use href="#i-triangle-alert"/></svg>'); wadah.append(el); balon.set(c, el); el.l = el.offsetWidth; el.h = el.offsetHeight; }
      const org = maaf.balon(c); if (org) v3.set(pos.v + org.x, 2.15, org.z); else v3.set(kX(c.k.x), TINGGI[c.k.jenisBalon || c.k.jenis], c.siapa && siapDemo && c.k.jenis === 'orang' ? demo.position.z + kZ(c.k.y) - PUSAT_Z : kZ(c.k.y)); v3.project(kam);
      if (c.siapa === 'penonton' && (!org || Math.abs(v3.x) > 1.03 || v3.z > 1)) { el.style.opacity = 0; el.y0 = undefined; continue; } // yang berkomentar sedang di luar layar
      const px = (v3.x * 0.5 + 0.5) * lebar, py = (0.5 - v3.y * 0.5) * tinggi, y0 = Math.max(108, Math.min(tinggi - el.h - 120, py - el.h - 14));
      let x = Math.max(8, Math.min(lebar - el.l - 8, px - el.l / 2)), y = y0;
      if (pil && x < pil.x + pil.l + 8 && x + el.l > pil.x - 8 && y < pil.y + pil.h + 8 && y + el.h > pil.y - 8) { const luar = px < lebar / 2 ? pil.x - el.l - 10 : pil.x + pil.l + 10; if (luar >= 8 && luar + el.l <= lebar - 8 && Math.abs(luar + el.l / 2 - px) < el.l + 60) x = luar; else y = pil.y + pil.h + 10; }
      for (const q of petak) if (x < q.x + q.l && x + el.l > q.x && y < q.y + q.h + 8 && y + el.h + 8 > q.y) y = Math.max(8, q.y - el.h - 10); // jangan saling menutupi
      petak.push({ x, y, l: el.l, h: el.h }); // yang digambar menyusul pelan, supaya balonnya tidak meloncat waktu menghindar
      if (el.y0 === undefined) { el.x0 = x; el.y0 = y; } else { const dtB = Math.min(0.05, dtBalon); susul(el, 'x0', x, 14, dtB); susul(el, 'y0', y, 8, dtB); } x = el.x0; y = el.y0;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.style.setProperty('--ekor', `${Math.max(16, Math.min(el.l - 16, px - x)).toFixed(0)}px`); el.style.opacity = c.t < 18 ? c.t / 18 : 1;
    }
  }

  // ===== perjalanan dari siang ke senja ke malam =====
  const warnaK = new THREE.Color(), lampuMati = new THREE.Color('#8b8f96'), lampuNyala = new THREE.Color('#ffe0ac');
  function aturHari(waktu) {
    const md = uMendung.value, h = hariKini(waktu, md), m = h.malam; waktuP = waktu; mendungL = md; uMalam.value = m; uSiang.value = h.siang; arahSurya.copy(h.arahSurya); arahBulan.copy(h.arahBulan);
    adegan.fog.color.copy(h.kabut); adegan.fog.density = h.padat; h.kabut.getRGB(warnaK, THREE.SRGBColorSpace); uKabut.value.set(warnaK.r, warnaK.g, warnaK.b);
    hemi.color.copy(h.langit); hemi.groundColor.copy(h.tanah); hemi.intensity = h.hemi; atas.color.copy(h.surya); atas.intensity = h.kuat; atas.castShadow = P.bayangan > 0; adaBayang = atas.castShadow && h.kuat > 0.02; /* castShadow jangan diganti di tengah main: semua shader disusun ulang dan gambarnya macet setengah detik */ paskanBayangan(h.arah);
    uSekitar.value.copy(h.sekitar); uTembus.value.copy(h.surya).multiplyScalar(h.kuat * (0.035 + 0.06 * (1 - h.siang) * (1 - m))); adegan.environmentIntensity = h.pantul;
    // lampu menyala bertahap mulai senja, dan ikut menyala saat mendung
    const l = Math.max(m, md * 0.75), s = Math.max(1 - h.siang, md * 0.8); bahanSorot.opacity = 0.05 + 0.29 * s + 0.18 * l; bahanSorotNpc.opacity = 0.34 * l; bahanEkor.opacity = 0.2 * s + 0.35 * l; bahanPendar.opacity = s * (0.5 + 0.5 * l) * (pakaiLensa ? 0.5 : 1); bahanGenang.opacity = (pakaiLensa ? 0.26 : 0.34) * l * l; uSorot.value = 0.05 * s + 0.40 * l; LAMPU.bahanLampu.color.lerpColors(lampuMati, lampuNyala, s).multiplyScalar(1 + (uNyala.value - 1) * s * 1.6);
    BAHAN.lampu.color.setScalar(1 + (uNyala.value - 1) * (0.45 + 0.55 * Math.max(l, s * 0.6))); // lampu mobil: siang cukup terang, malam berpendar
    const sorot = P.kabut && pakaiLensa && uSorot.value > 0.03; for (const k of kerucut) k.visible = sorot; for (const k of sinarDepan) k.visible = sorot;
    jalanB.un.uPuncak.value.set(0.56 - 0.14 * h.siang - 0.49 * m, 0.48 + 0.1 * h.siang - 0.39 * m, 0.58 + 0.14 * h.siang - 0.38 * m).lerp(uKabut.value, md * 0.8);
    berkas.un.uWarna.value.copy(h.surya); berkas.un.uKuat.value = 0.085 * Math.min(1, h.kuat / 4) * (1 - md) * (1 - m) * (0.55 + 0.45 * h.siang); berkas.mesh.visible = P.kabut && berkas.un.uKuat.value > 0.004;
    kawanan.un.uTampak.value = (1 - m) * (1 - md); kawanan.mesh.visible = kawanan.un.uTampak.value > 0.02; GUGUR.jatuh.un.uTerang.value = 0.35 + 0.65 * (1 - m) * (1 - 0.4 * md);
    for (const b of [bahanSorotNpc, bahanEkor, bahanGenang, bahanPendar]) b.visible = b.opacity > 0.01;
  }
  let hari = 0, pakaiLensa = false; siapkanPantulan(aturHari);

  let goncangH = 0, potongLayar = false, tibaL = 0, akhirL = '', dekatC = 0, dekatB = 0, goyangV = 0;
  let awal = true, siapGpu = false, lebar = 0, tinggi = 0, dprAwal = 1, dpr = 1, skala = 1, lama = 0, hit = -90, turun = 0, rataAwal = 0, goyah = 0, goncang = 0, xk = 0, fov = 58, gulirLalu = 0, wk = 0;
  // ===== preset grafik (mutu.js) =====
  let lensa = null, cermin = null, siapCermin = false, debu = null, laju = 0; const sinarK = { x: 0.5, y: 0.6, kuat: 0, warna: new THREE.Color() }, titikS = new THREE.Vector3();
  function aturMutu(v) {
    mutuKini = MUTU[v] ? v : 'sedang'; P = MUTU[mutuKini];
    pakaiLensa = !!P.lensa; if (P.lensa && lensa?.untuk !== mutuKini) { lensa?.hancur(); lensa = buatLensa(r, P.lensa, P.msaa); lensa.untuk = mutuKini; }
    uNyala.value = pakaiLensa && lensa.hdr ? 1.9 : 1; uHalus.value = pakaiLensa ? 1 : 0;
    if (P.cermin && !cermin) { cermin = buatCermin(r, jalanB.un); debu = buatDebu(uMalam); adegan.add(debu.mesh); }
    const b = atas.shadow; if (P.bayangan && b.mapSize.x !== P.bayangan) { b.mapSize.set(P.bayangan, P.bayangan); b.map?.dispose(); b.map = null; }
    jalanB.un.uPantulK.value = 0; jalanB.un.uGenang.value = P.genangan; kilau.mesh.visible = !P.cermin; if (debu) debu.mesh.visible = P.cermin;
    BAHAN.polos.clearcoat = armada.polos.clearcoat = P.catKilap ? 1 : 0; catBening.forEach(aturKilap);
    for (const m of pepohonan) m.count = Math.ceil(m.userData.penuh * P.pohon); for (const m of semakB) m.visible = P.semak; for (const m of rumpunB) m.count = Math.ceil(460 * (P.semak ? 1 : 0.4)); GUGUR.jatuh.mesh.visible = P.semak;
    for (const q of permukaanB) q.m.material = mutuKini === 'rendah' ? q.ringan : q.penuh;
    skala = 1; lama = turun = 0; hit = -90; siapGpu = false; lebar = 0; aturHari(hari);
  }
  const kini = new THREE.Vector3(0, 4, 12), lihat = new THREE.Vector3(0, 1, -8), tuju = new THREE.Vector3(), tl = new THREE.Vector3();
  const wLampu = new THREE.Color('#ffb868'), wEkor = new THREE.Color('#ff2c34');
  let vx0 = 0, vy0 = 0;
  const lambaiNilai = [0, 0]; let mundurP = 0;
  let tenang = bantu.tenang;
  function ukuran() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === lebar && h === tinggi)) return;
    lebar = w; tinggi = h; pasangUkuran(); kam.aspect = w / h; kam.updateProjectionMatrix();
  }
  // Kerapatan gambar dibatasi juga oleh jumlah pikselnya: layar laptop yang rapat bisa lebih dari 5 juta piksel, padahal bedanya hampir tidak kelihatan saat mobilnya melaju.
  const dprBawah = () => Math.min(P.dprMin, dprAwal);
  function pasangUkuran() { dprAwal = Math.min(devicePixelRatio || 1, P.dpr, Math.max(0.75, Math.sqrt(P.piksel * 1e6 / (lebar * tinggi)))); dpr = Math.max(dprBawah(), dprAwal * skala); r.setPixelRatio(dpr); r.setSize(lebar, tinggi, false); const v = r.getDrawingBufferSize(new THREE.Vector2()); if (pakaiLensa) lensa.ukuran(v.x, v.y); if (P.cermin) { cermin.ukuran(v.x, v.y, P.cermin); debu.un.uS.value = v.y; } }
  aturMutu(mutu);

  function gambar(s, input, dt) {
    ukuran(); if (!lebar) return;
    // Kalau perangkatnya kewalahan: kecilkan resolusi dulu, lalu turun satu preset.
    if (dt > 0 && dt < 200 && ++hit > 0 && turun >= 0) {
      lama += Math.min(dt, 45); // satu sendatan sesaat (notifikasi, tangkapan layar) tidak dihitung sebagai HP lemot
      if (hit === 50) {
        const rata = lama / hit, pasang = (v) => { skala = v; pasangUkuran(); hit = -15; }; lama = hit = 0;
        goyah = rata > 18.2 ? goyah + 1 : 0; // sedikit di bawah 60 FPS baru dianggap berat kalau dua kali berturut-turut
        if (rata > 20 || goyah > 1) {
          if (!turun) rataAwal = rata;
          const macet = turun >= 2 && rata > rataAwal * 0.92; // resolusi tidak menolong
          if (macet && rata > 31 && rata < 35.5) { turun = -1; pasang(1); } // pas 30 FPS: dibatasi mode hemat baterai, jadi kualitasnya dikembalikan
          else if (!macet && dpr > dprBawah() + 0.01) { turun++; pasang(dpr / dprAwal * Math.min(0.9, Math.max(0.7, Math.sqrt(17 / rata)))); } // makin berat, makin besar langkahnya
          else if (pakaiLensa && mutuKini === 'sedang' && rata > 23) { pakaiLensa = false; lensa.hancur(); lensa = null; uNyala.value = 1; uHalus.value = 0; turun = 0; aturHari(hari); pasang(1); } // efek kamera dilepas dulu, bayangan dan sisanya tetap
          else if (mutuKini !== URUTAN[0] && rata > 23) { aturMutu(URUTAN[URUTAN.indexOf(mutuKini) - 1]); saatTurun?.(mutuKini); ukuran(); }
          else if (macet) { turun = -1; pasang(1); }
        }
      }
    }
    const dtDetik = Math.min(dt, 50) / 1000; tenang = bantu.tenang;
    const d = Math.min(dt, 50) / 16.67, jeda = s.screen === 'PAUSED', main = s.screen !== 'MENU';
    if (!jeda) wk += dtDetik;
    const af = s.alfa ?? 1, halus = (a, b) => (a === undefined || Math.abs(b - a) > 40 ? b : a + (b - a) * af); // supaya mulus di layar 90/120 Hz
    const gulirKini = halus(s.gl, s.gulir), geser = (gulirKini - gulirLalu) / 10; gulirLalu = gulirKini;
    const aktif = input.sirine && s.energi > 0 && s.screen === 'PLAYING', kedip = aktif || !main;

    // makin jauh makin malam: siang di awal, senja di tengah jalan, malam sebelum sampai di Balai Warga
    const sasaran = main ? waktuDi(s.jarak / TUJUAN) : 0; hari += (sasaran - hari) * Math.min(1, 0.04 * d);
    // cuaca: hujannya datang cepat, jalannya basah dalam beberapa detik, lalu kering pelan-pelan
    const mauHujan = main && s.hujan ? 1 : 0; hujanK += Math.sign(mauHujan - hujanK) * Math.min(Math.abs(mauHujan - hujanK), jeda ? 0 : dtDetik / 1.4); basahK = main ? Math.min(1, Math.max(0, basahK + (jeda ? 0 : mauHujan ? dtDetik / 5 : -dtDetik / 26))) : 0;
    if (!main) hujanK = 0; uMendung.value = hujanK * hujanK * (3 - 2 * hujanK); jalanB.un.uBasah.value = basahK; jalanB.un.uHujan.value = hujanK; jalanB.un.uWaktuH.value = wk % 600; 
    hujan.mesh.visible = hujanK > 0.01; if (hujan.mesh.visible) { hujan.un.uT.value = wk; hujan.un.uZ.value = (hujan.un.uZ.value + geser) % 44; hujan.un.uK.value = hujanK; hujan.un.uL.value += ((s.screen === 'PLAYING' ? (aktif ? 1 : 0.6) : 0) - hujan.un.uL.value) * Math.min(1, 0.05 * d); hujan.banyak(tenang ? 260 : P.cermin ? 1000 : P.semak ? 520 : 300); }
    if (Math.abs(hari - waktuP) > 0.0005 || Math.abs(uMendung.value - mendungL) > 0.002) aturHari(hari); potretPantulan();

    // jalan, kota
    uGulir.value = (uGulir.value + geser / 20) % 20;
    // helai rumput dan benda kecil yang jauh tidak kelihatan, jadi tidak digambar
    for (const p of potongan) { p.position.z += geser; if (p.position.z > POTONG / 2 + 25) p.position.z -= POTONG * JUMLAH; const z = p.position.z, i = p.userData.nomor; rumpunB[i].visible = z > (P.semak ? -80 : -35); gugurB[i].visible = P.semak && z > -65; p.userData.perabot.visible = P.semak || z > -110; }
    for (const l of pendarL) l.scale.setScalar(3.6 * Math.min(1, Math.max(0.25, (2 - l.parent.position.z - l.position.z) / 24))); // pendar lampu mengecil saat hampir terlewati, supaya tidak menyilaukan
    // Balai Warga di ujung jalan: kota di belakang gerbangnya disembunyikan, daun gerbangnya mengikuti s.buka
    const adaBalai = s.gerbang !== null && s.gerbang !== undefined; gerbangZ = adaBalai ? -(s.gerbang - gulirKini) / 10 : null; balai.visible = adaBalai && gerbangZ > -300;
    const simpangZ = gambarSimpangTengah(s, jeda ? 0 : dtDetik, gulirKini, halus);
    for (const p of potongan) p.visible = (!balai.visible || p.position.z > gerbangZ + SIMPANG) && !simpangZ.some((sz) => Math.abs(p.position.z - sz) < 28);
    simpang.visible = balai.visible;
    if (balai.visible) { balai.position.z = simpang.position.z = gerbangZ; if (hijauL !== !!s.akhirHijau) simpang.userData.lampu(hijauL = !!s.akhirHijau); balai.userData.bukaGerbang(lembut(halus(s.bukaL ?? 0, s.buka))); }
    if (tibaL && !s.tiba && s.screen !== 'SAMPAI' || (akhirL && s.screen !== akhirL)) potongLayar = true; tibaL = s.tiba; akhirL = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI' ? s.screen : '';

    // iring-iringan, belakangan menyusul posisi mobil utama
    const x = kX(halus(s.xl, s.x)), ikut = (a, b, k) => a + (b - a) * (1 - Math.pow(1 - k, d));
    if (potongLayar) { pos.v = xk = x; awal = true; vip.rotation.set(0, 0, 0); mundurP = halusD.mundur = 0; canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }); potongLayar = false; } // main ulang atau ke menu: layarnya memudar masuk, tidak meloncat
    const lv = pos.v; pos.v = ikut(pos.v, x, 0.35); pos.k = kX(halus(s.badan.kawal.xl, s.badan.kawal.x)); s.badan.patwal.forEach((b, i) => (pos.p[i] = kX(halus(b.xl, b.x)))); // posisi pengawal dari totot.js, supaya sama dengan yang dihitung
    const vx = d ? (pos.v - lv) / d : 0, gerakK = Math.min(1, s.kec / 1.2);
    const ayun = Math.sin(wk * 9) * (0.002 + 0.006 * gerakK);
    vip.position.set(pos.v, ayun, 0); vip.rotation.set(0, ikut(vip.rotation.y, -vx * 1.1, 0.2), ikut(vip.rotation.z - goyangV, vx * 0.28, 0.2)); vip.rotation.z += goyangV = maaf.goyang; // K 1 bergoyang waktu digedor
    kawal.position.set(pos.k, -ayun, 6.3); kawal.rotation.y = ikut(kawal.rotation.y, -(x - pos.k) * 0.05, 0.2);

    patwal.forEach((m, i) => {
      const usai = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', t = usai ? pos.p[i] : x + (i ? 1.7 : -1.7); if (!i) mundurP = susul(halusD, 'mundur', usai && !s.tiba ? 5 : 0, 1.1, jeda ? 0 : dtDetik);
      // di gerbang: maju sedikit sambil membuka ke samping, lalu berhenti di sana sementara K 1 lewat di tengahnya
      const jaga = s.tiba === 2 ? lembut((Math.abs(pos.p[i]) - 1.7) / 3.3) : 0, diam = gerakK, zP = (i ? -7.4 : -6) - mundurP * (s.tiba ? 0 : 1) - jaga * JAGA_P + (s.tiba === 2 ? Math.max(0, gerbangZ + HENTI_K1) : 0) + Math.sin(wk * 1.3 + i * 2) * 0.25 * diam, lx = m.position.x, lz = m.position.z; m.position.set(pos.p[i], 0, zP);
      const majuP = s.tiba === 2 ? Math.max(0.004, lz - zP + geser) : 1, belokP = s.tiba === 2 ? -Math.atan2(pos.p[i] - lx, majuP) * 0.85 * (1 - jaga) : -(t - pos.p[i]) * 0.08 + (1 - diam) * Math.sin(wk * 0.9 + i * 2.1) * 0.05;
      const rebahDiam = (1 - diam) * ((i ? 0.048 : -0.048) + Math.sin(wk * 1.4 + i * 1.8) * 0.008);
      m.rotation.set(0, ikut(m.rotation.y, belokP, s.tiba ? 0.07 : 0.14), ikut(m.rotation.z, s.tiba === 2 ? 0 : -(t - pos.p[i]) * 0.2 + Math.sin(wk * 2 + i) * 0.02 * diam + rebahDiam, s.tiba ? 0.08 : 0.16));

      // Animasi tangan patwal sesekali melambai menyuruh NPC minggir (saat melaju)
      if (m.userData.bahu) {
        const siklus = (wk + i * 5) % 10; // satu lambaian tiap 5 detik, bergantian kiri dan kanan
        const mauLambai = !tenang && diam > 0.35 && siklus > 3 && siklus < 4.2;
        susul(lambaiNilai, i, mauLambai ? 1 : 0, 5, jeda ? 0 : dtDetik);
        const tlL = lambaiNilai[i], sgn = m.userData.sisi;
        const ayunTangan = Math.sin(wk * 9.2 + i * 1.9);
        m.userData.bahu.rotation.set(
          0.86 - tlL * 0.52,
          0,
          sgn * (0.14 + tlL * (1.72 + ayunTangan * 0.24))
        );
        m.userData.siku.rotation.set(
          0.34 - tlL * 0.24,
          0,
          sgn * tlL * (0.38 + ayunTangan * 0.52)
        );
      }
    });
    const kibar = 0.15 + 0.85 * Math.min(1, s.kec / 1.8);
    bendera.forEach((b, i) => { b.rotation.y = Math.sin(wk * (4 + 10 * kibar) + i) * 0.22 * kibar; b.rotation.x = Math.sin(wk * (3 + 8 * kibar) + i) * 0.08 * kibar; });

    // Animasi NPC orang di trotoar
    if (!jeda) {
      fotoLagi -= dtDetik; // orang yang memotret cuma muncul satu, tiap 6 sampai 10 detik
      for (const n of npcTrotoar) {
        const zn = n.g.parent.position.z + n.g.position.z; n.g.visible = zn > -P.dekat && zn < 16 && n.bagian < P.orang; // yang jauh tidak digambar
        if (n.peran === 'foto') { if (!n.g.visible) n.giliran = false; else if (!n.giliran && fotoLagi <= 0 && zn < -P.dekat * 0.65) { n.giliran = true; fotoLagi = acak(6, 10); } n.g.visible = !!n.giliran; }
        if (!n.g.visible && n.peran !== 'musik') continue;
        if (n.peran === 'musik') {
          // di ujung potongan jalan dia balik badan pelan-pelan, bukan pindah mendadak ke ujung lain
          if (Math.abs(n.g.position.z) > POTONG / 2 - 3) n.arahJalan = -Math.sign(n.g.position.z);
          n.laju ??= n.arahJalan; susul(n, 'laju', n.arahJalan, 1.8, dtDetik); n.g.position.z += n.laju * n.kecepatan * dtDetik; hadap(n.g, n.arahJalan > 0 ? PI : 0, 2.6, dtDetik);
          n.langkah = (n.langkah ?? n.fase) + 5.8 * dtDetik * Math.max(0.25, Math.abs(n.laju)); const langkah = n.langkah;
          const besar = 0.46 * Math.max(0.2, Math.abs(n.laju)), ayunK = Math.sin(langkah) * besar;
          melangkah(n.kakiL, n.lututL, langkah, besar); melangkah(n.kakiR, n.lututR, langkah + PI, besar);
          n.lenganL.rotation.x = -ayunK * 0.65;
          n.balas ??= 0; const b = susul(n, 'balas', s.dada > 0 && !s.noda && zn > -48 && zn < 8 ? 1 : 0, 5, dtDetik); n.lenganR.rotation.x = antara(ayunK * 0.65, 2.8, b); n.lenganR.rotation.z = Math.sin(wk * 9 + n.fase) * 0.4 * b;
          n.badan.position.y = 0.88 + Math.abs(Math.sin(langkah)) * 0.035;
          n.kepalaG.rotation.x = Math.sin(wk * 7.6 + n.fase) * 0.14;
          n.kepalaG.rotation.z = Math.sin(wk * 3.8 + n.fase) * 0.07;
        } else if (n.peran === 'foto') {
          n.g.rotation.y = n.ryDasar + Math.sin(wk * 1.4 + n.fase) * 0.24;
          n.badan.rotation.x = Math.sin(wk * 2.2 + n.fase) * 0.04;
          if (n.kilat) {
            const pFlash = (wk * 1.3 + n.fase) % 3.4;
            n.kilat.material.opacity = pFlash < 0.08 ? 0.9 : 0; n.kilat.visible = pFlash < 0.08;
          }
        } else {
          n.badan.position.y = 0.88 + Math.sin(wk * 1.8 + n.fase) * 0.008;
        }
      }
    }

    // strobo
    const f = tenang ? wk * 1.6 : wk * 5.8, nyalaF = (n) => (kedip ? (Math.floor(f + n) % 2 === 0 ? 1 : 0.06) : 0.12);
    for (const l of lampu) { const v = nyalaF(l.fase); l.m.material.color.copy(l.warna).multiplyScalar((0.25 + v * 1.1) * (v > 0.5 ? uNyala.value * 1.25 : 1)); l.p.material.opacity = kedip ? v * (0.95 - 0.45 * uSiang.value) : 0; l.p.visible = kedip; }
    const kuat = aktif ? 1 : kedip ? 0.55 : 0;
    const merahK = nyalaF(0) > 0.5; cahaya.color.copy(merahK ? cM : cB); cahaya.intensity = (merahK ? 75 : 95) * kuat * (1 - 0.55 * uSiang.value); cahaya.position.set(pos.k + (merahK ? -1.4 : 1.4), 2.6, 4);
    genang.forEach((m, i) => { m.material.opacity = nyalaF(i) * (pakaiLensa ? 0.22 : 0.36) * (1 - 0.6 * uSiang.value) * kuat; m.visible = m.material.opacity > 0.01; m.position.x = pos.k + (i ? 3 : -3); m.position.z = 1; });

    gambarDemo(s, jeda ? 0 : dt);
    gambarDada(s, jeda ? 0 : dtDetik, halus, vx);

    // noda & lecet di mobil pejabat akibat menerobos lampu merah
    const nodaKey = (s.nodaMobil ?? []).join(',');
    const baruKena = (s.lemparMobil ?? []).some((q) => q.sudah && !q._percik && (q._percik = true));
    if (s.lecet !== lecetLalu || nodaKey !== nodaLalu || baruKena) {
      if (s.lecet > lecetLalu || nodaKey.length > nodaLalu.length || baruKena) {
        percikMT = 1;
        const akhir = s.nodaMobil?.at(-1);
        percikM.material.color.set(akhir === 'telur' ? '#ffe28a' : akhir === 'tomat' ? '#e0302f' : '#8d6e4c');
        for (const b of butirM) { b.p.set(pos.v + acak(-0.4, 0.4), 1.05 + acak(0, 0.2), -1.35 + acak(-0.3, 0.3)); b.v.set(acak(-2.4, 2.4), acak(1.2, 3.6), acak(-1.8, 2.4)); }
      }
      lecetLalu = s.lecet ?? 0; nodaLalu = nodaKey;
      nodaMobil(lecetLalu, s.nodaMobil ?? []);
    }
    if (percikMT > 0) {
      percikMT = Math.max(0, percikMT - dtDetik * 1.4);
      butirM.forEach((b, i) => { b.v.y -= 9 * dtDetik; b.p.addScaledVector(b.v, dtDetik); objB.position.copy(b.p); objB.rotation.set(0, 0, 0); objB.scale.setScalar(Math.min(1, percikMT * 2.2) * 0.75); objB.updateMatrix(); percikM.setMatrixAt(i, objB.matrix); });
      objB.scale.setScalar(1); percikM.instanceMatrix.needsUpdate = true;
    }
    percikM.visible = percikMT > 0;

    // lalu lintas
    if (s.lalu !== laluL) { laluL = s.lalu; for (const k of [...model.keys()]) if (!laluL.includes(k)) parkirkan(k); }
    for (const k of s.lalu) {
      const m = ambil(k), u = m.userData, nx = kX(halus(k.xl, k.x)), z = kZ(halus(k.yl, k.y)), dtK = jeda ? 0 : dtDetik; m.visible = k.y > -1900 && (gerbangZ === null || z > gerbangZ + 2);
      if (u.zL !== undefined && z < u.zL - 40) u.muncul = 0; u.zL = z; u.muncul = z > -100 && u.muncul === 0 ? 1 : Math.min(1, u.muncul + dtK * 1.6); m.scale.setScalar(0.25 + 0.75 * mulus(u.muncul)); // di kejauhan muncul pelan
      m.rotation.y = ikut(m.rotation.y, -(k.vx || 0) * 0.07 + (k.belok || 0), jeda ? 0 : 0.15);
      if (k.oleng) { u.goyang.v -= k.oleng * (k.jenis === 'motor' ? 1.5 : 0.95); k.oleng = 0; } m.rotation.z = ayunkan(u.goyang, 0, 9.5, 0.17, dtK); // goyang di pegasnya habis kesenggol, lalu mereda sendiri
      const marah = (k.marah || 0) > s.tick && s.screen === 'PLAYING', b = ayunkan(u.marah, marah ? 1 : 0, 13, marah ? 0.42 : 1, dtK); u.tanda.visible = b > 0.02; if (u.tanda.visible) { u.tanda.scale.setScalar(Math.max(0.01, b) * (maaf.lakon?.k === k ? 0.5 : k.jenis === 'motor' ? 0.8 : 1.05) * (tenang ? 1 : 1 + Math.sin(wk * 8) * 0.09)); }
      m.position.set(nx, k.cegat && !tenang ? Math.sin(wk * 7.5) ** 2 * 0.03 * Math.max(0, b) : 0, z);
    }
    maaf.gambar(s, jeda ? 0 : dtDetik, wk, tenang, geser); gambarLintas(s, jeda ? 0 : dtDetik, halus); gambarLemparan(s);

    // petir energi
    petir.forEach((p, i) => { const e = s.isi[i]; p.g.visible = !!e; if (e) { p.g.position.set(kX(e.x), 0, kZ(halus(e.yl, e.y))); p.b.rotation.y = wk * 2.6; p.b.position.y = 1.35 + Math.sin(wk * 4) * 0.12; p.c.scale.setScalar(1 + Math.sin(wk * 5) * 0.08); } });
    if (s.pacu > pacuLalu) ledakT = 1; pacuLalu = s.pacu; ledakT = Math.max(0, ledakT - 0.035 * d); ledak.position.set(pos.v, 1.2, 0); ledak.scale.setScalar(3 + (1 - ledakT) * 9); ledak.material.opacity = ledakT * 0.8; ledak.visible = ledakT > 0.01;

    // garis angin
    angin.material.opacity = ikut(angin.material.opacity, aktif && !tenang ? 0.3 : 0, 0.1);
    if (angin.material.opacity > 0.01) { titik.forEach((t, i) => { t.z += geser * 2.4; if (t.z > 14) { t.z = acak(-90, -60); t.x = pos.v + pilih([-1, 1]) * acak(3.5, 9); } o.position.set(t.x, t.y, t.z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); angin.setMatrixAt(i, o.matrix); }); angin.instanceMatrix.needsUpdate = true; angin.visible = true; } else angin.visible = false;

    // kamera: di menu keliling iring-iringan, saat main di belakang mobil
    const tegak = kam.aspect < 1;
    xk = ikut(xk, pos.v, 0.08);
    if (!main) { const a = Math.sin(wk * 0.22) * 0.75 + 0.35, j = tegak ? 15 : 11.5; tuju.set(pos.v + Math.sin(a) * j, tegak ? 4.6 : 3.2, Math.cos(a) * j + 1); tl.set(pos.v, tegak ? 0.6 : 0.4, 0.5); }
    else { tuju.set(xk * 0.82, tegak ? 8.2 : 5.8, tegak ? 17.5 : 14.4); tl.set(xk * 0.9, tegak ? -1.6 : 0.5, -7); }
    if (naikA > 0.02 && !tenang) { tuju.y -= naikA * (tegak ? 1.1 : 0.7); tuju.z -= naikA * (tegak ? 2.4 : 1.8); }
    dekatC = ikut(dekatC, !tenang && s.lalu.some((k) => k.cegat?.fase === 'cegat') ? 1 : 0, 0.035); dekatB = ikut(dekatB, s.tiba ? 1 : 0, 0.02); // mendekat waktu dicegat, dan sedikit menengadah ke gedung waktu sampai
    if (main) { const lampuT = s.lampuMerah?.fase === 'tunggu' ? 1 : 0; tuju.y -= dekatC * (tegak ? 1.6 : 1.2); tuju.z -= dekatC * (tegak ? 3 : 2.6); tl.y += dekatC * 0.6 + dekatB * (tegak ? 1.6 : 1.1) + lampuT * 1.15; }
    const lakon = main && !tenang ? maaf.lakon : null, pintuS = lakon && maaf.sopir;
    if (lakon) { // waktu ada yang turun, kamera pindah ke samping kanan K 1, tempat semuanya terjadi
      const motorK = lakon.gedor, temu = maaf.salam, pintuK = lakon.diPintu, kananK = Math.min(5.4, 7.4 - pos.v), sisaK = 5.4 - kananK; // pintuK = pejabatnya sedang turun, naik, atau berdiri di dekat pintu
      const [zL, zT, xT, zS] = motorK ? [5.1, 7.6, 1.4, 0.2] : pintuK ? [4.4, 7.2, 0.9, -1.9] : [0.9, 3.8, 0.8, -4.4];
      if (tegak) { tuju.set(pos.v + Math.min(kananK, 5), 5, zT + 1.9 + sisaK * 0.6); tl.set(pos.v + xT + 0.25, -0.1, zS); } else { tuju.set(pos.v + kananK, 2.9, zL + sisaK); tl.set(pos.v + xT - 0.1, 0.8, zS); }
      if (lakon.massa && !temu) { if (tegak) { tuju.set(pos.v + Math.min(kananK, 4.1), 4.4, 7.4 + sisaK * 0.6); tl.set(pos.v + 0.35, 0.55, -0.5); } else { tuju.set(pos.v + Math.min(kananK, 4.3), 3.2, 4.3 + sisaK); tl.set(pos.v + 0.45, 0.85, -0.7); } } // warganya ramai: lebih tinggi, supaya yang di seberang mobil juga kelihatan
      if (temu) { const j = tegak ? 3.3 : 2.7; tuju.set(pos.v + temu.x + temu.nx * j + (motorK ? 0.9 : 0), 1.7, temu.z + temu.nz * j); tl.set(pos.v + temu.x, tegak ? 1.2 : 1.16, temu.z); } // jabat tangan: dari dekat dan dari samping
    }
    if (pintuS) { const maks = 7.5 - pos.v - pintuS.x, dx = Math.min(tegak ? 2.6 : 3.5, maks), dz = Math.max(pintuS.belakang, Math.sqrt(Math.max(0, (tegak ? 5.6 : 4.3) ** 2 - dx * dx))); tuju.set(pos.v + pintuS.x + dx, tegak ? 2.3 : 1.85, pintuS.z + dz); tl.set(pos.v + pintuS.x - 0.5, 0.95, pintuS.z + 0.1); } // sopirnya membuka pintu dan turun, atau naik lagi
    if (layarAkhir) { const naikK = s.tiba ? 0.75 : 0, pintuA = 2.3 * (1 - Math.min(1, jalanP.s / 2.5)); tuju.set(cx + (tegak ? 4.4 : 4.8), (tegak ? 5.8 : 4.2) - naikK, (tegak ? 5.6 : 3) + naikK + pintuA); tl.set(cx - naikK * 0.4, (tegak ? 0.2 : 1) + naikK, PUSAT_Z + pintuA); } // mundur dulu supaya pintunya kelihatan waktu pejabatnya keluar
    if (awal) { awal = false; for (const [o, ke] of [[kini, tuju], [lihat, tl]]) { o.copy(ke); Object.assign(lajuDari(o), { x: 0, y: 0, z: 0 }); } } // gambar pertama: langsung di tempatnya
    const kk = layarAkhir ? 1.7 : pintuS ? 3.4 : lakon ? 2.4 : 4.2; for (const n of ['x', 'y', 'z']) { susul(kini, n, tuju[n], kk, dtDetik || 0.001); susul(lihat, n, tl[n], kk, dtDetik || 0.001); } // mulai dan berhenti pelan
    if (s.benturan) { if (!tenang) goncang = Math.max(goncang, 0.11 * s.benturan); s.benturan = 0; }
    goncang = ikut(goncang, aktif && !tenang ? 0.03 : 0, 0.1);
    goncangH = ikut(goncangH, goncang, 0.3); kam.position.set(kini.x + Math.sin(wk * 41) * goncangH, kini.y + Math.sin(wk * 53) * goncangH, kini.z); kam.lookAt(lihat);
    const fv = (tegak ? 62 : 50) + (aktif ? 8 : 0); fov = ikut(fov, fv, 0.06); if (Math.abs(kam.fov - fov) > 0.02) { kam.fov = fov; kam.updateProjectionMatrix(); }
    // di menu, gambarnya digeser supaya mobilnya tidak ketutup panel
    vx0 = ikut(vx0, main || tegak ? 0 : -0.2, 0.09); vy0 = ikut(vy0, main || !tegak ? 0 : 0.24, 0.09);
    if (Math.abs(vx0) + Math.abs(vy0) > 0.002) { kam.setViewOffset(lebar, tinggi, vx0 * lebar, vy0 * tinggi, lebar, tinggi); } else if (kam.view?.enabled) kam.clearViewOffset();
    bahanLangit.uniforms.uTime.value = wk;
    uAnginPohon.value = tenang ? 0 : wk;
    langit.position.x = kam.position.x;
    // kilau lampu di aspal basah
    if (!P.cermin && basahK < 0.03) kilau.mesh.visible = false;
    else if (!P.cermin) {
      const m = Math.max(uMalam.value, uMendung.value * 0.85); kilau.mulai(basahK);
      for (const p of potongan) if (p.visible) for (const a of [-1, 1]) for (const lz of [-15, 15]) { const z = p.position.z + lz; if (m > 0.05 && z < 6 && z > -85) kilau.taruh(a * (BAHU - 1), 6.2, z, wLampu, 0.12 + 0.62 * m, 1.7, 13); }
      const ekor = (x, z, w, y, k) => { for (const a of w ? [-1, 1] : [0]) kilau.taruh(x + a * w, y, z, wEkor, k, 0.8, 4.2); };
      for (const k of s.lalu) { const q = model.get(k); if (q.visible && q.position.z < 9 && q.position.z > -95) ekor(q.position.x, q.position.z + q.userData.pj, k.jenis === 'motor' ? 0 : 0.62, 0.8, 0.35 + 0.55 * m); }
      ekor(pos.v, 2.7, 0.7, 0.75, 0.35 + 0.55 * m); ekor(pos.k, 8.8, 0.7, 0.75, 0.35 + 0.55 * m);
      if (kuat) { kilau.taruh(pos.k - 0.42, 1.65, 6.4, cM, nyalaF(0) * 1.1 * kuat, 1.8, 6); kilau.taruh(pos.k + 0.42, 1.65, 6.4, cB, nyalaF(1) * 1.3 * kuat, 1.8, 6); patwal.forEach((q, i) => kilau.taruh(pos.p[i], 1.15, q.position.z + 1, i ? cB : cM, nyalaF(i) * 0.9 * kuat, 1.1, 5)); }
      kilau.selesai();
    }
    GUGUR.jatuh.un.uZ.value = (GUGUR.jatuh.un.uZ.value + geser) % 58; if (!tenang) GUGUR.jatuh.un.uT.value = kawanan.un.uT.value = berkas.un.uT.value = wk; berkas.un.uZ.value = (berkas.un.uZ.value + geser) % 120;
    if (P.cermin) { debu.un.uZ.value = (debu.un.uZ.value + geser) % 60; debu.un.uT.value = wk; }
    laju = ikut(laju, tenang || !main || layarAkhir || jeda ? 0 : aktif ? 1 : s.pacu > 0 ? 0.8 : 0.3 * Math.min(1, s.kec / 3), 0.08);
    armada.perbarui();
    if (!siapGpu) { siapGpu = true; susunShader('compile'); } // semua shader disiapkan di awal, bukan saat pertama muncul
    // Cermin menggambar ulang hampir seluruh kota, jadi hanya dipakai saat jalannya basah. Genangan kecil di jalan kering cukup memakai pantulan hitungan.
    const cerminK = P.cermin ? landai(0.02, 0.22, basahK) : 0; jalanB.un.uPantulK.value = cerminK;
    if (P.cermin && (cerminK > 0 || !siapCermin)) { siapCermin = true; potretCermin(); }
    r.shadowMap.needsUpdate = adaBayang;
    if (pakaiLensa) { aturSinar(); r.setRenderTarget(lensa.utama); r.clear(); r.render(adegan, kam); lensa.tampil(laju, wk, uMalam.value, uSiang.value, uMendung.value, sinarK); } else r.render(adegan, kam);
    dtBalon = dtDetik; gambarBalon(s);
  }
  // Shader harus disusun dengan sasaran gambar yang sama seperti saat main. Kalau tidak, three.js menyusunnya dua kali.
  function susunShader(cara) { r.setRenderTarget(pakaiLensa ? lensa.utama : null); const j = r[cara](adegan, kam); r.setRenderTarget(null); lensa?.siap(); return j; }
  // Dipanggil saat layar muat masih tampil: shader, gambar, dan bentuk semuanya dikirim ke kartu grafis sekarang, termasuk Balai Warga yang baru muncul di akhir.
  // Kalau dikirim saat bendanya pertama kali kelihatan, permainannya tersendat.
  async function siapkan(lapor = () => {}) { // lapor(0..1) = sejauh mana, untuk layar muatnya
    if (campur) { r.setRenderTarget(campur, 0, 0); r.compile(layarC, kamC); r.setRenderTarget(null); } // baru dipakai waktu hari mulai gelap
    const jeda = (ms) => new Promise((o) => setTimeout(o, ms)); await Promise.race([susunShader('compileAsync'), jeda(8000)]); lapor(0.4);
    const peta = new Set(), asal = []; adegan.traverse((n) => { asal.push([n, n.visible, n.frustumCulled]); for (const m of [n.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image && !v.isRenderTargetTexture) peta.add(v); });
    let t = performance.now(); const napas = async () => { if (performance.now() - t > 12) { await jeda(0); t = performance.now(); } }; // dicicil, supaya layar muatnya tetap bergerak
    for (const v of peta) { r.initTexture(v); await napas(); } lapor(0.6);
    const akar = adegan.children.filter((n) => !n.isLight && n !== atas.target); for (const [n] of asal) { n.visible = true; n.frustumCulled = false; } for (const n of akar) n.visible = false; let ke = 0;
    for (const n of akar) { if (++ke % 12 === 0) lapor(0.6 + 0.4 * ke / akar.length); n.visible = true; r.shadowMap.needsUpdate = adaBayang; r.setRenderTarget(pakaiLensa ? lensa.utama : null); r.render(adegan, kam); r.clear(); r.setRenderTarget(null); n.visible = false; await napas(); }
    for (const [n, tampak, pilah] of asal) { n.visible = tampak; n.frustumCulled = pilah; }
  }
  // Yang dicerminkan cukup yang kelihatan di aspal basah: pohon, tiang, dan kendaraan yang jauh dilewati karena pantulannya sudah lebur dengan kabut.
  const diumpet = [], umpetkan = (m) => { if (m.visible) { m.visible = false; diumpet.push(m); } };
  function potretCermin() {
    for (const m of [jalan, tanah, debu.mesh, hujan.mesh, berkas.mesh, kawanan.mesh, GUGUR.jatuh.mesh, angin]) umpetkan(m);
    for (const p of potongan) if (p.visible && p.position.z < -75) p.userData.jauhC.forEach(umpetkan);
    armada.umpetJauh(true);
    cermin.potret(adegan, kam); armada.umpetJauh(false); for (const m of diumpet) m.visible = true; diumpet.length = 0;
  }
  // Letak matahari (atau bulan) di layar, sumber berkas cahaya. Di luar layar berkasnya memudar.
  function aturSinar() {
    const bulan = uMalam.value > 0.55, arah = bulan ? arahBulan : arahSurya; kam.updateMatrixWorld(); titikS.copy(arah).multiplyScalar(300).add(kam.position).applyMatrix4(kam.matrixWorldInverse); const depan = titikS.z < 0; titikS.applyMatrix4(kam.projectionMatrix);
    sinarK.x = titikS.x * 0.5 + 0.5; sinarK.y = titikS.y * 0.5 + 0.5; const luar = Math.max(Math.abs(titikS.x), Math.abs(titikS.y)), terang = bulan ? 0.22 * (uMalam.value - 0.55) / 0.45 : 0.85 * (1 - 0.4 * uSiang.value) * Math.max(0, 1 - uMalam.value / 0.5);
    sinarK.kuat = depan ? terang * (1 - uMendung.value) * (1 - Math.min(1, Math.max(0, (luar - 1) / 0.6))) : 0; if (bulan) sinarK.warna.setRGB(0.7, 0.8, 1); else sinarK.warna.setRGB(1, 0.78, 0.5);
  }
  // HP bisa mencabut kartu grafis saat aplikasinya ditinggal. three.js memulihkan bentuk dan tekstur sendiri,
  // tapi potret pantulan cahaya ikut hilang; tanpa dipotret ulang semuanya jadi gelap.
  function pulihkan() { pm = new THREE.PMREMGenerator(r); siapkanPantulan(aturHari); sisiC = mC = 0; r.shadowMap.needsUpdate = true; }
  canvas.addEventListener('webglcontextrestored', pulihkan);
  return {
    gambar, mutu: aturMutu,
    siapkan, get padat() { return P.padat; },
    // letak sambungan potongan jalan yang terdekat dengan `gulir`, supaya gerbang Balai Warga pas di ujung potongannya
    // Pertigaannya mengisi SIMPANG meter terakhir. Sambungan ke-4 dari tiap 10 dilewati, karena zebra cross jalan utama jatuh persis di depan zebra cross pertigaan.
    sambungan: (gulir) => { const p = POTONG * 10, awalan = 450; let n = Math.round((gulir + awalan) / p); if (n % 10 === 4) n++; return p * n - awalan + SIMPANG * 10; },
    simpang: (gulir) => { const p = POTONG * 10, awalan = 150; return p * Math.round((gulir + awalan) / p) - awalan; },
    henti: HENTI_K1 * 10, lajur: LINTASAN, tepi: 170, maaf: WAKTU_MAAF,
    hancur() {
      canvas.removeEventListener('webglcontextrestored', pulihkan);
      armada.hancur(); lensa?.hancur(); cermin?.hancur(); jalanB.un.uData.value.dispose();
      adegan.traverse((n) => {
        n.geometry?.dispose();
        for (const m of [n.material].flat()) if (m) {
          m.map?.dispose();
          m.emissiveMap?.dispose();
          m.normalMap?.dispose();
          m.roughnessMap?.dispose();
          m.dispose();
        }
      });
      wadah.remove(); ruang.traverse((n) => { n.geometry?.dispose(); n.material?.dispose?.(); }); potret.forEach((p) => p.dispose()); bahanC.dispose(); pm.dispose(); r.dispose();
    },
  };
}
