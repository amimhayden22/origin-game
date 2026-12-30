import * as THREE from 'three';
import { bantu } from './tempo.js';
import { bahanJalan, bahanSorotKabut, buatBerkas, buatCermin, buatDebu, buatHujan, buatKilau, buatLensa } from './efek3d.js';
import { buatHari, waktuDi } from './hari3d.js';
import { UKURAN, acak, buatAlat, pilih } from '../simulator/alat.js';
import { MUTU, URUTAN } from '../simulator/mutu.js';
import { air, asasin as buatAsasin, bahanLangit as buatBahanLangit, burung as buatBurung, daunGugur, kerb as buatKerb, lampuJalan, LALU_LINTAS, mobilPatwal, mobilPejabat, motorPatwal, papanJalan, perabotJalan, pejabat as buatPejabat, pejabatAtap, pejalanKaki, pelataran, petir as buatPetir, pohonAngsana, pohonPalem, pohonTrembesi, anginPohon, poster, bahanPoster, rumput, sandal, semak, telur, tomat, trotoar, warga as buatWarga, WARNA_BARANG, buatKota } from '../simulator/aset/index.js';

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
  adegan.add(langit);

  // pantulan cat mobil & kaca gedung: ruang kecil berisi langit yang sama, dipotret ulang sedikit demi sedikit saat hari makin gelap
  let pm = new THREE.PMREMGenerator(r); const ruang = new THREE.Scene(), panelR = [];
  ruang.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), buatBahanLangit(alat, nilaiLangit, false)));
  // panel terang di atas dan samping: garis cahaya yang meluncur di bodi mobil. Deretan gedung di kiri kanan ikut terpantul gelap.
  for (const [w, h, d, x, y, z, siang, senja, k] of [[8, 0.5, 30, 0, 18, 0, '#f4f8ff', '#c8d0ff', 4.2], [0.5, 8, 24, -22, 8, 0, '#cfe0f5', '#9db4ff', 2.2], [0.5, 8, 24, 22, 8, 0, '#ffedcf', '#ffa468', 3.2], [1, 9, 70, -30, 2, 0, '#8d8a84', '#4a4048', 0.5], [1, 9, 70, 30, 2, 0, '#6f7177', '#3c353f', 0.5]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()), C = (c, q) => new THREE.Color(c).multiplyScalar(q); m.position.set(x, y, z); ruang.add(m);
    panelR.push({ m, warna: [C(siang, k), C(senja, k), C(y > 12 ? '#8fa6e0' : '#ffc890', k * (y > 12 ? 0.1 : 0.4))] });
  }
  // Siang, senja, dan malam dipotret sekali saat memuat, lalu dicampur di GPU. (Memotret ulang di tengah permainan bikin tersendat.)
  let potret = [], campur = null, sisiC = 0, mC = 0, waktuP = 0;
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
  const pasangStrobo = (m) => { for (const l of m.userData.strobo ?? []) strobo(m, l.x, l.y, l.z, l.w, l.warna, l.fase, l.ukuran); return m; };
  const vip = mobilPejabat(alat), { bendera = [], pintu = new THREE.Group(), bukaAtap = () => {}, dada: DADA = { z: 0.3, tinggi: 1.52 } } = vip.userData;
  const kawal = pasangStrobo(mobilPatwal(alat)), patwal = [-1, 1].map((sisi) => pasangStrobo(motorPatwal(alat, { sisi })));
  adegan.add(vip, kawal, ...patwal); [vip, kawal, ...patwal].forEach(beriBayang);

  // sorot lampu depan di aspal
  const sorotTex = alfaTex(128, 256, (u, v) => { const lebarS = 0.16 + 0.34 * v, x = Math.abs(u - 0.5) / lebarS; return 0.95 * (1 - landai(0.45, 1, x)) * Math.pow(1 - v, 1.7) * landai(0, 0.04, v); });
  const bahanSorot = new THREE.MeshBasicMaterial({ map: sorotTex, color: '#fff2d6', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), bahanSorotNpc = bahanSorot.clone(), bahanEkor = new THREE.SpriteMaterial({ map: pijarTex, color: '#ff3040', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const sorot = new THREE.Mesh(new THREE.PlaneGeometry(6, 15), bahanSorot); sorot.rotation.x = -PI / 2; sorot.position.set(0, 0.035, -10); vip.add(sorot);
  const cahaya = new THREE.PointLight('#ff2f45', 0, 26, 1.6), cM = new THREE.Color('#ff2f45'), cB = new THREE.Color('#2f7bff'); adegan.add(cahaya);
  const genang = ['#ff2f45', '#2f7bff'].map((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 20), new THREE.MeshBasicMaterial({ map: pijarTex, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(i ? 3 : -3, 0.04, 0); adegan.add(m); return m; });

  // ===== jalan dan kota =====
  const uGulir = { value: 0 }, jalanB = bahanJalan({ aspal: tekstur('aspal', true, 1, 1, { rendah: 2, sedang: 6 }[mutu] ?? 16), data: tekstur('data', false, 1, 1, { rendah: 1, sedang: 2 }[mutu] ?? 8) }, uGulir, uMalam, uKabut);
  const jalan = new THREE.Mesh(new THREE.PlaneGeometry(BAHU * 2, 300), jalanB.bahan); jalan.rotation.x = -PI / 2; jalan.position.z = -125; jalan.receiveShadow = true; adegan.add(jalan);
  // kilau lampu di aspal basah (Rendah dan Sedang) atau pantulan cermin sungguhan (Tinggi)
  const kilau = buatKilau(72, jalanB.un); adegan.add(kilau.mesh);
  const hujan = buatHujan(); adegan.add(hujan.mesh); let hujanK = 0, basahK = 0, mendungL = -1;
  const tanah = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), kusam('#39445a')); tanah.rotation.x = -PI / 2; tanah.position.set(0, -0.06, -120); adegan.add(tanah);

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
    demo.add(w.g); return w;
  });
  const bayangOrang = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: pijarTex, color: '#05070f', transparent: true, opacity: 0.55, depthWrite: false }), warga.length + 1); bayangOrang.frustumCulled = false; demo.add(bayangOrang);
  // ===== dada dada: pejabat berdiri di atap K 1, dan "asasin" bersenjata telur, tomat, sandal, atau pistol air =====
  const diAtap = pejabatAtap(alat); diAtap.g.position.z = DADA.z; diAtap.g.visible = false; vip.add(diAtap.g);
  const peluru = Object.fromEntries(Object.entries({ telur, tomat, sandal, air }).map(([n, buat]) => { const m = buat(alat); m.visible = false; adegan.add(m); return [n, m]; }));
  const asasin = buatAsasin(alat), { pistol } = asasin;
  const pertanda = pijar('#ff4d5e', 3.4, 0.55), tapak = new THREE.Mesh(geoTapak(), new THREE.MeshBasicMaterial({ color: '#ff5a68', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); pertanda.position.y = 1.2; tapak.position.y = 0.05; asasin.g.add(pertanda, tapak); asasin.g.visible = false; adegan.add(hemat(asasin.g));
  function geoTapak() { return new THREE.RingGeometry(0.62, 0.78, 32).rotateX(-PI / 2); }
  const PERCIK = 18, percik = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 0), std('#ffffff', 0.5), PERCIK), butir = Array.from({ length: PERCIK }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })); percik.frustumCulled = false; percik.visible = false; adegan.add(percik);
  beriBayang(diAtap.g); beriBayang(asasin.g);
  // pegas teredam: geraknya mulai dan berhenti pelan, dan boleh berubah arah di tengah jalan tanpa loncat
  const pegas = () => ({ x: 0, v: 0 }), ayunkan = (o, ke, cepat, redam, dt) => { for (let sisa = dt; sisa > 0; sisa -= 1 / 120) { const h = Math.min(sisa, 1 / 120); o.v += (cepat * cepat * (ke - o.x) - 2 * redam * cepat * o.v) * h; o.x += o.v * h; } return o.x; };
  const gNaik = pegas(), gToleh = pegas(), gKepala = pegas(), gTangan = pegas(), gKaget = pegas(), gMiring = pegas(), gAtap = pegas(), antara = (a, b, t) => a + (b - a) * t;
  let naikA = 0, lamaDada = 0, arahDada = 1, arahLempar = 1, kenaLalu = 0, percikT = 0; const pL = new THREE.Vector3(), pK = new THREE.Vector3();
  function gambarDada(s, dtDetik, halus, vx) {
    // pejabat di atap: atapnya terbuka, dia berdiri sambil menegakkan badan, lalu menyapa satu sisi dan menoleh pelan ke sisi lain
    const berdiri = s.dada > 0; if (berdiri && lamaDada === 0) arahDada = -arahDada; lamaDada = berdiri ? lamaDada + dtDetik : 0;
    if (s.asasin) arahLempar = s.asasin.sisi;
    const n = ayunkan(gNaik, berdiri ? 1 : 0, berdiri ? 7.5 : 12, berdiri ? 0.82 : 1, dtDetik); naikA = Math.min(1, Math.max(0, n)); const buka = ayunkan(gAtap, berdiri || n > 0.12 ? 1 : 0, 14, 1, dtDetik), tampak = berdiri || n > 0.015 || buka > 0.01; diAtap.g.visible = tampak;
    if (tampak) {
      const kena = !!s.noda && berdiri, sapu = Math.cos(PI * mulus((lamaDada - 0.45) / 2.1)), t = ayunkan(gToleh, kena ? arahLempar * 0.75 : berdiri ? arahDada * sapu * 0.72 : 0, kena ? 8 : 3.6, 1, dtDetik), kp = ayunkan(gKepala, kena ? arahLempar * 0.45 : berdiri ? arahDada * sapu * 0.78 : 0, kena ? 9 : 4.6, 1, dtDetik);
      const L = ayunkan(gTangan, berdiri && n > 0.5 ? 1 : 0, berdiri ? 7 : 16, berdiri ? 0.8 : 1, dtDetik), K = ayunkan(gKaget, kena || (s.noda && !berdiri) ? 1 : 0, 13, tenang ? 1 : 0.55, dtDetik), m = ayunkan(gMiring, Math.max(-0.2, Math.min(0.2, vx * 1.6)), 6, 0.45, dtDetik), jongkok = 1 - naikA;
      diAtap.g.position.y = antara(DADA.tinggi - 1.32, DADA.tinggi, n) + (tenang ? 0 : Math.sin(wk * 2.3) * 0.006);
      diAtap.g.rotation.z = m; diAtap.badan.rotation.set(-0.5 * jongkok - 0.05 + 0.3 * K, t, 0); // minus = condong ke depan
      const w = wk * (tenang ? 5 : 10.5), lambai = Math.sin(w) * L * (1 - Math.min(1, K)), angguk = Math.max(0, Math.sin(lamaDada * 2.6 - 0.8)) * 0.12 * L;
      diAtap.kepala.rotation.set(0.42 * jongkok - angguk + 0.18 * K, kp + (tenang ? 0 : Math.sin(wk * 24) * 0.07 * K), lambai * 0.03 - t * 0.12);
      const [kiri, kanan] = diAtap.lengan, k1 = Math.min(1, Math.max(0, K)), sendikan = (q, x, z) => q.rotation.set(x, 0, z);
      // tangan kanan: siku terangkat, yang melambai lengan bawahnya; telapak menyusul sedikit terlambat
      sendikan(kanan.bahu, antara(antara(0.35, 0.22, L), 1.75, k1), antara(antara(0.06, 1.95, L) + lambai * 0.07, -0.12, k1)); sendikan(kanan.siku, antara(antara(1.9, 0.05, L), 1.45, k1), antara(antara(0, 1.05, L) + lambai * 0.36, -0.35, k1)); sendikan(kanan.telapak, 0, Math.sin(w - 0.9) * 0.24 * L * (1 - k1));
      // tangan kiri: bertumpu di tepi atap
      sendikan(kiri.bahu, antara(antara(0.35, 0.12, L), 1.75, k1), antara(antara(-0.06, -0.62, L), 0.12, k1)); sendikan(kiri.siku, antara(antara(1.9, 0.1, L), 1.45, k1), antara(antara(0, 0.42, L), 0.35, k1)); sendikan(kiri.telapak, antara(0, 0.9 * L, 1 - k1), 0);
      diAtap.belepotan(s.noda, arahLempar);
    } else { gNaik.x = gNaik.v = gTangan.x = gTangan.v = gKaget.x = gKaget.v = gAtap.x = gAtap.v = 0; }
    bukaAtap(tampak ? Math.min(1, Math.max(0, buka)) : 0);
    // asasin
    const a = s.asasin; asasin.g.visible = !!a; for (const n in peluru) peluru[n].visible = !!a && a.jenis === n && (!!a.dari || (a.fase === 'incar' && n !== 'air'));
    if (a) {
      const ax = kX(halus(a.xl, a.x)), az = kZ(halus(a.yl, a.y)), lari = a.fase === 'kabur', hx = pos.v - ax, hz = 0 - az; asasin.g.position.set(ax, Math.abs(ax) > BAHU ? 0.16 : 0.02, az); asasin.g.rotation.y = lari ? -a.sisi * PI / 2 : Math.atan2(-hx, -hz);
      const l = lari ? Math.sin(wk * 14) * 0.9 : 0; melangkah(asasin.kaki[0], asasin.lutut[0], wk * 14, lari ? 0.9 : 0); melangkah(asasin.kaki[1], asasin.lutut[1], wk * 14 + PI, lari ? 0.9 : 0); const air = a.jenis === 'air', ayun = a.fase === 'lempar' ? Math.min(1, a.t / 7) : 0;
      asasin.tangan[1].rotation.set(lari ? l * 0.8 : air ? 1.5 : 3.0 - ayun * 2 + (ayun ? 0 : Math.sin(wk * 7) * 0.12), 0, air ? 0 : 0.1); asasin.tangan[0].rotation.set(lari ? -l * 0.8 : air ? 1.4 : 0.9, 0, air ? -0.35 : 0.1); pistol.visible = air;
      pertanda.visible = tapak.visible = !lari; tapak.scale.setScalar(tenang ? 1 : 1 + Math.sin(wk * 9) * 0.1);
      const m = peluru[a.jenis];
      if (m.visible) {
        if (a.dari) {
          const q = Math.max(0, a.p - (1 - (s.alfa ?? 1)) / a.terbang), x0 = kX(a.dari.x), z0 = kZ(a.dari.y), y0 = air ? 2 : 2.9, y1 = 2.32, taruh = (v, t) => v.set(x0 + (pos.v - x0) * t, y0 + (y1 - y0) * t + 4 * t * (1 - t) * a.lengkung, z0 + (DADA.z - z0) * t);
          taruh(pK, q); taruh(pL, q + 0.03); m.position.copy(pK); if (air) m.lookAt(pL); else m.rotation.set(wk * 11, wk * 5, 0); m.visible = pK.y > 0.1;
        } else { m.position.set(ax + a.sisi * 0.1, 3.0, az + 0.15); m.rotation.set(0.3, 0, 0); }
      }
    }
    // percikan saat kena
    if (s.kena !== kenaLalu) { if (s.kena > kenaLalu) { percikT = 1; percik.material.color.set(WARNA_BARANG[s.noda] || '#ffffff'); for (const b of butir) { b.p.set(pos.v + acak(-0.15, 0.15), 2.4 + acak(-0.1, 0.2), 0.2); b.v.set(acak(-2.6, 2.6), acak(0.8, 4.2), acak(-1.6, 3)); } } kenaLalu = s.kena; }
    if (percikT > 0) { percikT = Math.max(0, percikT - dtDetik * 1.25); butir.forEach((b, i) => { b.v.y -= 9 * dtDetik; b.p.addScaledVector(b.v, dtDetik); objB.position.copy(b.p); objB.rotation.set(0, 0, 0); objB.scale.setScalar(Math.min(1, percikT * 2.2)); objB.updateMatrix(); percik.setMatrixAt(i, objB.matrix); }); objB.scale.setScalar(1); percik.instanceMatrix.needsUpdate = true; } percik.visible = percikT > 0;
  }

  const mulus = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, objB = new THREE.Object3D();
  let fotoLagi = 2;
  beriBayang(demo); for (const n of npcTrotoar) beriBayang(n.g);
  let akhirW = 0, layarAkhir = '', cx = 0;
  function gambarDemo(s, dt) {
    const akhir = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI';
    if (!akhir) { if (layarAkhir) { layarAkhir = ''; demo.visible = pintu.visible = false; akhirW = 0; } return; }
    if (!layarAkhir) {
      layarAkhir = s.screen; akhirW = 0; cx = pos.v; demo.position.set(cx, 0, PUSAT_Z); demo.visible = pintu.visible = true;
      for (const w of warga) { const a = w.tx < 0 ? -1 : 1; w.x = a * acak(8.4, 10.6) - cx; w.z = w.tz + acak(-9, 5); w.jalan = 0; if (w.kertas) w.kertas.material = POSTER[s.screen][w.nomor % 4]; }
    }
    akhirW += Math.min(dt, 50) / 1000; const t = akhirW, senang = layarAkhir === 'SAMPAI', u = t - (senang ? 3.2 : 4); // massa berkumpul dulu, baru pejabatnya turun
    // pintu terbuka, pejabat keluar, lalu berjalan ke depan mobil
    pintu.rotation.y = 1.05 * mulus((u - 0.1) / 0.5) * (1 - mulus((u - 1.9) / 0.6));
    const p1 = mulus((u - 0.5) / 0.6), p2 = mulus((u - 1.1) / 1.6), P = pejabat, jx = 1.15 + p1 * 0.6, jz = 6 + 0.1; // lewat sisi yang dibiarkan terbuka oleh massa
    const lx = jx + (0 - jx) * mulus((p2 - 0.55) / 0.45), lz = jz + (0 - jz) * Math.min(1, p2 / 0.8), diam = p2 >= 1; // lewat samping mobil dulu
    P.g.visible = u > 0.5; P.g.position.set(lx, -0.35 * (1 - p1), lz);
    P.g.rotation.y = diam ? PI + 0.42 + Math.sin(t * 0.9) * 0.35 : p2 > 0.55 ? 0.7 : 0;
    const ayun = diam ? 0 : Math.sin(t * 9) * 0.5; P.kaki.forEach((q, i) => melangkah(q, P.lutut[i], t * 9 + i * PI, diam ? 0 : 0.5));
    const bicara = s.celoteh.some((c) => c.siapa === 'pejabat');
    if (!diam) { P.tangan[0].rotation.set(-ayun * 0.7, 0, 0); P.tangan[1].rotation.set(ayun * 0.7, 0, 0); P.badan.rotation.x = 0; }
    else if (senang) { P.tangan[0].rotation.set(0.1, 0, 0.1); P.tangan[1].rotation.set(2.75, 0, Math.sin(t * 7) * 0.3); }
    else { // menenangkan warga; saat minta maaf, kedua tangan dirapatkan dan menunduk
      const m = bicara ? 1 : 0; P.badan.rotation.x += ((bicara ? -0.24 : 0) - P.badan.rotation.x) * 0.08;
      P.tangan.forEach((q, i) => { const a = i ? 1 : -1; q.rotation.x += ((m ? 1.35 : 0.95 + Math.sin(t * 4 + i) * 0.14) - q.rotation.x) * 0.12; q.rotation.z += ((m ? -a * 0.42 : a * 0.28) - q.rotation.z) * 0.12; });
    }
    // warga berlari dari trotoar, lalu berdiri mengelilingi
    warga.forEach((w, i) => {
      const sampai = Math.hypot(w.tx - w.x, w.tz - w.z);
      if (t > w.tunda + 0.4 && sampai > 0.06) { const v = Math.min(sampai, Math.min(dt, 50) / 1000 * (senang ? 3.6 : 4.4)); w.x += ((w.tx - w.x) / sampai) * v; w.z += ((w.tz - w.z) / sampai) * v; }
      const lari = t > w.tunda + 0.4 && sampai > 0.12, hx = lari ? w.tx - w.x : (P.g.visible ? lx : 0.8) - w.x, hz = lari ? w.tz - w.z : (P.g.visible ? lz : 5) - w.z; // menghadap mobil dulu, lalu mengikuti pejabatnya
      w.g.rotation.y = Math.atan2(-hx, -hz); const l = lari ? Math.sin(t * 13 + w.fase) * 0.8 : 0; for (let q = 0; q < 2; q++) melangkah(w.kaki[q], w.lutut[q], t * 13 + w.fase + q * PI, lari ? 0.8 : 0); w.berdiri(!lari);
      const semangat = bicara ? 0.35 : 1, loncat = lari ? Math.abs(Math.sin(t * 13 + w.fase)) * 0.06 : Math.max(0, Math.sin(t * 6 + w.fase)) * (senang ? 0.1 : 0.05) * semangat;
      w.g.position.set(w.x, loncat, w.z);
      if (lari) { w.tangan[0].rotation.set(-l * 0.8, 0, 0); w.tangan[1].rotation.set(l * 0.8, 0, 0); }
      else if (w.poster) w.tangan.forEach((q, a) => q.rotation.set(2.75, 0, a ? -0.28 : 0.28));
      else if (senang) w.tangan.forEach((q, a) => q.rotation.set(2.5 + Math.sin(t * 9 + w.fase) * 0.2, 0, (a ? -1 : 1) * 0.2));
      else { w.tangan[0].rotation.set(0.15, 0, 0); w.tangan[1].rotation.set((i % 3 ? 2.45 + Math.sin(t * 7 + w.fase) * 0.42 : 1.35 + Math.sin(t * 5 + w.fase) * 0.15) * (0.35 + 0.65 * semangat), 0, 0); } // mengepal atau menunjuk
      if (w.poster) { w.poster.position.set(w.x, loncat + Math.sin(t * 5 + w.fase) * 0.05, w.z); w.poster.rotation.y = 0.42; w.poster.rotation.z = Math.sin(t * 3 + w.fase) * 0.06; }
      objB.position.set(w.x, 0.03, w.z); objB.updateMatrix(); bayangOrang.setMatrixAt(i, objB.matrix);
    });
    objB.position.set(lx, P.g.visible ? 0.03 : -5, lz); objB.updateMatrix(); bayangOrang.setMatrixAt(warga.length, objB.matrix); bayangOrang.instanceMatrix.needsUpdate = true;
    // cahaya hangat di titik kumpul supaya jelas juga saat malam
    cahaya.color.set('#ffd9a8'); cahaya.intensity = 70 * mulus(t / 1.5); cahaya.position.set(cx + 2, 5, PUSAT_Z + 3);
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
    const g = new THREE.Group();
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

    for (const [p, daftar] of [[POHON.trembesi, pTrembesi], [POHON.angsana, pAngsana], [POHON.palem, pPalem]]) if (daftar.length) { daftar.sort(() => Math.random() - 0.5); for (const m of [banyak(p.batang, p.bahanBatang, daftar, 0.045), banyak(p.daun, p.bahanDaun, daftar, 0.045)]) { m.userData.penuh = daftar.length; pepohonan.push(m); g.add(m); if (m.material === p.bahanDaun) warnai(m, daftar.length, 0.16); } }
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
    g.add(banyak(LAMPU.rangka, LAMPU.bahanRangka, ti), banyak(LAMPU.lampu, LAMPU.bahanLampu, ti), banyak(geoGenang, bahanGenang, gn)); const kc = banyak(geoKerucut, bahanKerucut, la); kc.visible = false; kerucut.push(kc); g.add(kc);

    g.userData.perabot = perabotJalan(alat); g.userData.perabot.traverse((c) => c.layers.set(1)); g.add(...isiKota(POTONG), g.userData.perabot);

    if (n % 2 === 0) g.add(papanJalan(alat, { nomor: n / 2 }));
    for (const c of g.children) if (!npcTrotoar.some((q) => q.g === c)) { c.updateMatrix(); c.matrixAutoUpdate = false; }
    g.traverse((c) => { if (c.isInstancedMesh && c.material !== bahanKerucut && c.material !== bahanGenang && c.material !== LAMPU.bahanLampu && c.material !== SEMAK.bahanDaun && c.material !== LAJUR[2].bahanRumpun && c.material !== GUGUR.bahan) c.castShadow = true; });
    g.userData.nomor = n; g.position.z = 15 - n * POTONG; adegan.add(g); return g;
  });

  // garis angin saat sirine
  const angin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 5), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), 34); angin.frustumCulled = false;
  const titik = Array.from({ length: 34 }, () => ({ x: pilih([-1, 1]) * acak(3.5, 9), y: acak(0.6, 6), z: acak(-80, 10) })); adegan.add(angin);

  // ===== lalu lintas: tiap kendaraan punya model modern sendiri =====
  const model = new Map();
  function ambil(k) {
    let m = model.get(k); if (m) return m;
    const jenis = LALU_LINTAS[k.jenis] ?? LALU_LINTAS.mobil; m = jenis.buat(alat, pilih(jenis.warna));
    // lampu depan dan belakang, terlihat saat gelap
    const pj = jenis.ujung, st = new THREE.Mesh(new THREE.PlaneGeometry(k.jenis === 'motor' ? 2.6 : 4.8, 11), bahanSorotNpc); st.rotation.x = -PI / 2; st.position.set(0, 0.035, -pj - 5.4);
    const ek = new THREE.Sprite(bahanEkor); ek.scale.set(k.jenis === 'motor' ? 1.3 : 3.6, 1.5, 1); ek.position.set(0, 0.78, pj + 0.15); m.add(st, ek);
    bekukan(m); beriBayang(m); m.userData.pj = pj; model.set(k, m); adegan.add(m); return m;
  }

  // ===== petir energi =====
  const petir = Array.from({ length: 4 }, () => { const p = buatPetir(alat); p.g.visible = false; adegan.add(p.g); return p; });
  const ledak = pijar('#ffd45e', 1, 0); adegan.add(ledak); let ledakT = 0, pacuLalu = 0;

  // ===== balon protes warga (elemen HTML, supaya tulisannya tajam) =====
  const wadah = document.createElement('div'); wadah.className = 'celoteh'; wadah.setAttribute('aria-hidden', 'true'); canvas.parentElement?.append(wadah);
  let pil = null; // letak pesan di tengah atas, supaya balon tidak menutupinya
  const balon = new Map(), v3 = new THREE.Vector3(), TINGGI = { orang: 2.1, atap: 3.2, asasin: 3.2, truk: 3, angkot: 2.5, motor: 2.4, mobil: 2 };
  function gambarBalon(s) {
    if (!balon.size && !s.celoteh.length) return;
    const ada = new Set(s.screen === 'MENU' ? [] : s.celoteh);
    for (const [c, el] of balon) if (!ada.has(c)) { el.remove(); balon.delete(c); }
    if (!s.teksT) pil = null; else if (!pil || pil.teks !== s.teks || ++pil.n % 12 === 0) { const e = canvas.parentElement.querySelector('.pentas__teks'); pil = e && { teks: e.textContent === s.teks ? s.teks : '', n: 0, x: e.offsetLeft, y: e.offsetTop, l: e.offsetWidth, h: e.offsetHeight }; }
    const petak = [];
    for (const c of ada) {
      let el = balon.get(c); if (!el) { el = document.createElement('p'); el.textContent = c.teks; el.className = c.baik ? 'baik' : c.siapa && c.siapa !== 'warga' ? c.siapa : ''; if (c.siapa === 'awas') el.insertAdjacentHTML('afterbegin', '<svg class="icon"><use href="#i-triangle-alert"/></svg>'); wadah.append(el); balon.set(c, el); el.l = el.offsetWidth; el.h = el.offsetHeight; }
      v3.set(kX(c.k.x), TINGGI[c.k.jenisBalon || c.k.jenis], kZ(c.k.y)).project(kam);
      const px = (v3.x * 0.5 + 0.5) * lebar, py = (0.5 - v3.y * 0.5) * tinggi, y0 = Math.max(108, Math.min(tinggi - el.h - 120, py - el.h - 14));
      let x = Math.max(8, Math.min(lebar - el.l - 8, px - el.l / 2)), y = y0;
      if (pil && x < pil.x + pil.l + 8 && x + el.l > pil.x - 8 && y < pil.y + pil.h + 8 && y + el.h > pil.y - 8) { const luar = px < lebar / 2 ? pil.x - el.l - 10 : pil.x + pil.l + 10; if (luar >= 8 && luar + el.l <= lebar - 8 && Math.abs(luar + el.l / 2 - px) < el.l + 60) x = luar; else y = pil.y + pil.h + 10; }
      for (const q of petak) if (x < q.x + q.l && x + el.l > q.x && y < q.y + q.h + 8 && y + el.h + 8 > q.y) y = Math.max(8, q.y - el.h - 10); // jangan saling menutupi
      petak.push({ x, y, l: el.l, h: el.h });
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.style.setProperty('--ekor', `${Math.max(16, Math.min(el.l - 16, px - x)).toFixed(0)}px`); el.style.opacity = c.t < 18 ? c.t / 18 : 1;
    }
  }

  // ===== perjalanan dari siang ke senja ke malam =====
  const warnaK = new THREE.Color(), lampuMati = new THREE.Color('#8b8f96'), lampuNyala = new THREE.Color('#ffe0ac');
  function aturHari(waktu) {
    const md = uMendung.value, h = hariKini(waktu, md), m = h.malam; waktuP = waktu; mendungL = md; uMalam.value = m; uSiang.value = h.siang; arahSurya.copy(h.arahSurya); arahBulan.copy(h.arahBulan);
    adegan.fog.color.copy(h.kabut); adegan.fog.density = h.padat; h.kabut.getRGB(warnaK, THREE.SRGBColorSpace); uKabut.value.set(warnaK.r, warnaK.g, warnaK.b);
    hemi.color.copy(h.langit); hemi.groundColor.copy(h.tanah); hemi.intensity = h.hemi; atas.color.copy(h.surya); atas.intensity = h.kuat; atas.castShadow = P.bayangan > 0 && h.kuat > 0.02; paskanBayangan(h.arah);
    uSekitar.value.copy(h.sekitar); uTembus.value.copy(h.surya).multiplyScalar(h.kuat * (0.035 + 0.06 * (1 - h.siang) * (1 - m))); adegan.environmentIntensity = h.pantul;
    // lampu menyala bertahap mulai senja, dan ikut menyala saat mendung
    const l = Math.max(m, md * 0.75), s = Math.max(1 - h.siang, md * 0.8); bahanSorot.opacity = 0.05 + 0.29 * s + 0.18 * l; bahanSorotNpc.opacity = 0.34 * l; bahanEkor.opacity = 0.2 * s + 0.35 * l; bahanPendar.opacity = s * (0.5 + 0.5 * l) * (pakaiLensa ? 0.5 : 1); bahanGenang.opacity = (pakaiLensa ? 0.26 : 0.34) * l * l; uSorot.value = 0.05 * s + 0.40 * l; LAMPU.bahanLampu.color.lerpColors(lampuMati, lampuNyala, s).multiplyScalar(1 + (uNyala.value - 1) * s * 1.6);
    BAHAN.lampu.color.setScalar(1 + (uNyala.value - 1) * (0.45 + 0.55 * Math.max(l, s * 0.6))); // lampu mobil: siang cukup terang, malam berpendar
    const sorot = P.kabut && pakaiLensa && uSorot.value > 0.03; for (const k of kerucut) k.visible = sorot; for (const k of sinarDepan) k.visible = sorot;
    jalanB.un.uPuncak.value.set(0.56 - 0.14 * h.siang - 0.49 * m, 0.48 + 0.1 * h.siang - 0.39 * m, 0.58 + 0.14 * h.siang - 0.38 * m).lerp(uKabut.value, md * 0.8);
    berkas.un.uWarna.value.copy(h.surya); berkas.un.uKuat.value = 0.17 * Math.min(1, h.kuat / 4) * (1 - md) * (1 - m) * (0.55 + 0.45 * h.siang); berkas.mesh.visible = P.kabut && berkas.un.uKuat.value > 0.004;
    kawanan.un.uTampak.value = (1 - m) * (1 - md); kawanan.mesh.visible = kawanan.un.uTampak.value > 0.02; GUGUR.jatuh.un.uTerang.value = 0.35 + 0.65 * (1 - m) * (1 - 0.4 * md);
    for (const b of [bahanSorotNpc, bahanEkor, bahanGenang, bahanPendar]) b.visible = b.opacity > 0.01;
  }
  let hari = 0, pakaiLensa = false; siapkanPantulan(aturHari);

  let awal = true, siapGpu = false, lebar = 0, tinggi = 0, dprAwal = 1, dpr = 1, lama = 0, hit = -90, turun = 0, rataAwal = 0, goncang = 0, xk = 0, fov = 58, gulirLalu = 0, wk = 0;
  // ===== preset grafik (mutu.js) =====
  let lensa = null, cermin = null, debu = null, laju = 0; const sinarK = { x: 0.5, y: 0.6, kuat: 0, warna: new THREE.Color() }, titikS = new THREE.Vector3();
  function aturMutu(v) {
    mutuKini = MUTU[v] ? v : 'sedang'; P = MUTU[mutuKini];
    pakaiLensa = !!P.lensa; if (P.lensa && lensa?.untuk !== mutuKini) { lensa?.hancur(); lensa = buatLensa(r, P.lensa, P.msaa); lensa.untuk = mutuKini; }
    uNyala.value = pakaiLensa && lensa.hdr ? 1.9 : 1; uHalus.value = pakaiLensa ? 1 : 0;
    if (P.cermin && !cermin) { cermin = buatCermin(r, jalanB.un); debu = buatDebu(uMalam); adegan.add(debu.mesh); }
    const b = atas.shadow; if (P.bayangan && b.mapSize.x !== P.bayangan) { b.mapSize.set(P.bayangan, P.bayangan); b.map?.dispose(); b.map = null; }
    jalanB.un.uPantulK.value = P.cermin ? 1 : 0; jalanB.un.uGenang.value = P.genangan; kilau.mesh.visible = !P.cermin; if (debu) debu.mesh.visible = P.cermin;
    BAHAN.polos.clearcoat = vip.children[0].material.clearcoat = P.catKilap ? 1 : 0;
    for (const m of pepohonan) m.count = Math.ceil(m.userData.penuh * P.pohon); for (const m of semakB) m.visible = P.semak; for (const m of rumpunB) m.count = Math.ceil(460 * (P.semak ? 1 : 0.4)); GUGUR.jatuh.mesh.visible = P.semak;
    for (const q of permukaanB) q.m.material = mutuKini === 'rendah' ? q.ringan : q.penuh;
    dprAwal = dpr = Math.min(devicePixelRatio || 1, P.dpr); lama = turun = 0; hit = -90; siapGpu = false; lebar = 0; aturHari(hari);
  }
  const pos = { v: 0, k: 0, p: [0, 0] }, kini = new THREE.Vector3(0, 4, 12), lihat = new THREE.Vector3(0, 1, -8), tuju = new THREE.Vector3(), tl = new THREE.Vector3();
  const wLampu = new THREE.Color('#ffb868'), wEkor = new THREE.Color('#ff2c34');
  let vx0 = 0, vy0 = 0;
  const lambaiNilai = [0, 0]; let mundurP = 0;
  let tenang = bantu.tenang;
  function ukuran() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === lebar && h === tinggi)) return;
    lebar = w; tinggi = h; pasangUkuran(); kam.aspect = w / h; kam.updateProjectionMatrix();
  }
  function pasangUkuran() { r.setPixelRatio(dpr); r.setSize(lebar, tinggi, false); const v = r.getDrawingBufferSize(new THREE.Vector2()); if (pakaiLensa) lensa.ukuran(v.x, v.y); if (P.cermin) { cermin.ukuran(v.x, v.y); debu.un.uS.value = v.y; } }
  aturMutu(mutu);

  function gambar(s, input, dt) {
    ukuran(); if (!lebar) return;
    // Kalau perangkatnya kewalahan: kecilkan resolusi dulu, lalu turun satu preset.
    if (dt > 0 && dt < 200 && ++hit > 0 && turun >= 0) {
      lama += Math.min(dt, 45); // satu sendatan sesaat (notifikasi, tangkapan layar) tidak dihitung sebagai HP lemot
      if (hit === 50) {
        const rata = lama / hit, pasang = (v) => { dpr = v; pasangUkuran(); hit = -15; }; lama = hit = 0;
        if (rata > 20) {
          if (!turun) rataAwal = rata;
          const macet = turun >= 2 && rata > rataAwal * 0.92; // resolusi tidak menolong
          if (macet && rata > 31 && rata < 35.5) { turun = -1; pasang(dprAwal); } // pas 30 FPS: dibatasi mode hemat baterai, jadi kualitasnya dikembalikan
          else if (!macet && dpr > P.dprMin) { turun++; pasang(Math.max(P.dprMin, dpr * 0.85)); }
          else if (pakaiLensa && mutuKini === 'sedang' && rata > 23) { pakaiLensa = false; lensa.hancur(); lensa = null; uNyala.value = 1; uHalus.value = 0; turun = 0; aturHari(hari); pasang(dprAwal); } // efek kamera dilepas dulu, bayangan dan sisanya tetap
          else if (mutuKini !== URUTAN[0] && rata > 23) { aturMutu(URUTAN[URUTAN.indexOf(mutuKini) - 1]); saatTurun?.(mutuKini); ukuran(); }
          else if (macet) { turun = -1; pasang(dprAwal); }
        }
      }
    }
    const dtDetik = Math.min(dt, 50) / 1000; tenang = bantu.tenang;
    const d = Math.min(dt, 50) / 16.67, jeda = s.screen === 'PAUSED', main = s.screen !== 'MENU';
    if (!jeda) wk += dtDetik;
    const af = s.alfa ?? 1, halus = (a, b) => (a === undefined || Math.abs(b - a) > 40 ? b : a + (b - a) * af); // supaya mulus di layar 90/120 Hz
    const gulirKini = halus(s.gl, s.gulir), geser = (gulirKini - gulirLalu) / 10; gulirLalu = gulirKini;
    const aktif = input.sirine && s.energi > 0 && s.screen === 'PLAYING', kedip = aktif || !main;

    // makin jauh makin malam: siang di awal, senja di tengah jalan, malam menjelang sampai
    const sasaran = main ? waktuDi(s.jarak) : 0; hari += (sasaran - hari) * Math.min(1, 0.04 * d);
    // cuaca: hujannya datang cepat, jalannya basah dalam beberapa detik, lalu kering pelan-pelan
    const mauHujan = main && s.hujan ? 1 : 0; hujanK += Math.sign(mauHujan - hujanK) * Math.min(Math.abs(mauHujan - hujanK), jeda ? 0 : dtDetik / 1.4); basahK = main ? Math.min(1, Math.max(0, basahK + (jeda ? 0 : mauHujan ? dtDetik / 5 : -dtDetik / 26))) : 0;
    if (!main) hujanK = 0; uMendung.value = hujanK * hujanK * (3 - 2 * hujanK); jalanB.un.uBasah.value = basahK; jalanB.un.uHujan.value = hujanK; jalanB.un.uWaktuH.value = wk % 600; 
    hujan.mesh.visible = hujanK > 0.01; if (hujan.mesh.visible) { hujan.un.uT.value = wk; hujan.un.uZ.value = (hujan.un.uZ.value + geser) % 44; hujan.un.uK.value = hujanK; hujan.un.uL.value += ((s.screen === 'PLAYING' ? (aktif ? 1 : 0.6) : 0) - hujan.un.uL.value) * Math.min(1, 0.05 * d); hujan.banyak(tenang ? 260 : P.cermin ? 1000 : P.semak ? 520 : 300); }
    if (Math.abs(hari - waktuP) > 0.0005 || Math.abs(uMendung.value - mendungL) > 0.002) aturHari(hari); potretPantulan();

    // jalan, kota
    uGulir.value = (uGulir.value + geser / 20) % 20;
    for (const p of potongan) { p.position.z += geser; if (p.position.z > POTONG / 2 + 25) p.position.z -= POTONG * JUMLAH; const z = p.position.z, i = p.userData.nomor; rumpunB[i].visible = z > (P.semak ? -80 : -35); gugurB[i].visible = P.semak && z > -65; p.userData.perabot.visible = P.semak || z > -110; }
    for (const l of pendarL) l.scale.setScalar(3.6 * Math.min(1, Math.max(0.25, (2 - l.parent.position.z - l.position.z) / 24))); // pendar lampu mengecil saat hampir terlewati, supaya tidak menyilaukan // helai rumput dan benda kecil yang jauh tidak kelihatan, jadi tidak digambar

    // iring-iringan, belakangan menyusul posisi mobil utama
    const x = kX(halus(s.xl, s.x)), ikut = (a, b, k) => a + (b - a) * (1 - Math.pow(1 - k, d));
    const lv = pos.v; pos.v = ikut(pos.v, x, 0.35); pos.k = kX(halus(s.badan.kawal.xl, s.badan.kawal.x)); s.badan.patwal.forEach((b, i) => (pos.p[i] = kX(halus(b.xl, b.x)))); // posisi pengawal dari totot.js, supaya sama dengan yang dihitung
    const vx = d ? (pos.v - lv) / d : 0;
    const ayun = Math.sin(wk * 9) * 0.008;
    vip.position.set(pos.v, ayun, 0); vip.rotation.set(0, ikut(vip.rotation.y, -vx * 1.1, 0.2), ikut(vip.rotation.z, vx * 0.28, 0.2));
    kawal.position.set(pos.k, -ayun, 6.3); kawal.rotation.y = ikut(kawal.rotation.y, -(x - pos.k) * 0.05, 0.2);

    patwal.forEach((m, i) => {
      const usai = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', t = usai ? pos.p[i] : x + (i ? 1.7 : -1.7); mundurP = ikut(mundurP, usai ? 5 : 0, 0.02);
      m.position.set(pos.p[i], 0, (i ? -7.4 : -6) - mundurP + Math.sin(wk * 1.3 + i * 2) * 0.25);
      m.rotation.set(0, -(t - pos.p[i]) * 0.08, -(t - pos.p[i]) * 0.2 + Math.sin(wk * 2 + i) * 0.02);

      // Animasi tangan patwal sesekali melambai menyuruh NPC minggir
      if (m.userData.bahu) {
        const siklus = (wk + i * 5) % 10; // satu lambaian tiap 5 detik, bergantian kiri dan kanan
        const mauLambai = !tenang && siklus > 3 && siklus < 4.2;
        lambaiNilai[i] = ikut(lambaiNilai[i], mauLambai ? 1 : 0, 0.14);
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
    bendera.forEach((b, i) => { b.rotation.y = Math.sin(wk * 14 + i) * 0.22; b.rotation.x = Math.sin(wk * 11 + i) * 0.08; });

    // Animasi NPC orang di trotoar
    if (!jeda) {
      fotoLagi -= dtDetik; // orang yang memotret cuma muncul satu, tiap 6 sampai 10 detik
      for (const n of npcTrotoar) {
        const zn = n.g.parent.position.z + n.g.position.z; n.g.visible = zn > -P.dekat && zn < 16 && n.bagian < P.orang; // yang jauh tidak digambar
        if (n.peran === 'foto') { if (!n.g.visible) n.giliran = false; else if (!n.giliran && fotoLagi <= 0 && zn < -P.dekat * 0.65) { n.giliran = true; fotoLagi = acak(6, 10); } n.g.visible = !!n.giliran; }
        if (!n.g.visible && n.peran !== 'musik') continue;
        if (n.peran === 'musik') {
          n.g.position.z += n.arahJalan * n.kecepatan * dtDetik;
          if (n.g.position.z > POTONG / 2 - 2) n.g.position.z = -POTONG / 2 + 2;
          else if (n.g.position.z < -POTONG / 2 + 2) n.g.position.z = POTONG / 2 - 2;
          const langkah = wk * 5.8 + n.fase;
          const ayunK = Math.sin(langkah) * 0.46;
          melangkah(n.kakiL, n.lututL, langkah, 0.46); melangkah(n.kakiR, n.lututR, langkah + PI, 0.46);
          n.lenganL.rotation.x = -ayunK * 0.65;
          const balas = s.dada > 0 && !s.noda && zn > -48 && zn < 8; n.lenganR.rotation.x = balas ? 2.8 : ayunK * 0.65; n.lenganR.rotation.z = balas ? Math.sin(wk * 9 + n.fase) * 0.4 : 0;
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

    // lalu lintas
    for (const k of s.lalu) { const m = ambil(k), nx = kX(halus(k.xl, k.x)); m.visible = k.y > -1900; m.rotation.y = ikut(m.rotation.y, -(k.vx || 0) * 0.07, 0.15); m.position.set(nx, 0, kZ(halus(k.yl, k.y)));
      if (k.oleng) { m.userData.oleng = 1; m.userData.arah = k.oleng; k.oleng = 0; } // goyang sebentar habis kesenggol
      if (m.userData.oleng > 0.01) { m.userData.oleng *= Math.pow(0.94, d); m.rotation.z = -m.userData.arah * Math.sin(m.userData.oleng * 14) * 0.09 * m.userData.oleng; } else m.rotation.z = 0; }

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
    if (layarAkhir) { tuju.set(cx + (tegak ? 4.4 : 4.8), tegak ? 5.8 : 4.2, tegak ? 5.6 : 3); tl.set(cx, tegak ? 0.2 : 1, PUSAT_Z); }
    const kk = awal ? 1 : layarAkhir ? 0.04 : 0.07; awal = false;
    kini.x = ikut(kini.x, tuju.x, kk); kini.y = ikut(kini.y, tuju.y, kk); kini.z = ikut(kini.z, tuju.z, kk); lihat.x = ikut(lihat.x, tl.x, kk); lihat.y = ikut(lihat.y, tl.y, kk); lihat.z = ikut(lihat.z, tl.z, kk);
    if (s.benturan) { s.benturan = 0; if (!tenang) goncang = 0.11; }
    goncang = ikut(goncang, aktif && !tenang ? 0.03 : 0, 0.1);
    kam.position.set(kini.x + Math.sin(wk * 41) * goncang, kini.y + Math.sin(wk * 53) * goncang, kini.z); kam.lookAt(lihat);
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
      for (const p of potongan) for (const a of [-1, 1]) for (const lz of [-15, 15]) { const z = p.position.z + lz; if (m > 0.05 && z < 6 && z > -85) kilau.taruh(a * (BAHU - 1), 6.2, z, wLampu, 0.12 + 0.62 * m, 1.7, 13); }
      const ekor = (x, z, w, y, k) => { for (const a of w ? [-1, 1] : [0]) kilau.taruh(x + a * w, y, z, wEkor, k, 0.8, 4.2); };
      for (const k of s.lalu) { const q = model.get(k); if (q.visible && q.position.z < 9 && q.position.z > -95) ekor(q.position.x, q.position.z + q.userData.pj, k.jenis === 'motor' ? 0 : 0.62, 0.8, 0.35 + 0.55 * m); }
      ekor(pos.v, 2.7, 0.7, 0.75, 0.35 + 0.55 * m); ekor(pos.k, 8.8, 0.7, 0.75, 0.35 + 0.55 * m);
      if (kuat) { kilau.taruh(pos.k - 0.42, 1.65, 6.4, cM, nyalaF(0) * 1.1 * kuat, 1.8, 6); kilau.taruh(pos.k + 0.42, 1.65, 6.4, cB, nyalaF(1) * 1.3 * kuat, 1.8, 6); patwal.forEach((q, i) => kilau.taruh(pos.p[i], 1.15, q.position.z + 1, i ? cB : cM, nyalaF(i) * 0.9 * kuat, 1.1, 5)); }
      kilau.selesai();
    }
    GUGUR.jatuh.un.uZ.value = (GUGUR.jatuh.un.uZ.value + geser) % 58; if (!tenang) GUGUR.jatuh.un.uT.value = kawanan.un.uT.value = berkas.un.uT.value = wk; berkas.un.uZ.value = (berkas.un.uZ.value + geser) % 120;
    if (P.cermin) { debu.un.uZ.value = (debu.un.uZ.value + geser) % 60; debu.un.uT.value = wk; }
    laju = ikut(laju, tenang || !main || layarAkhir || jeda ? 0 : aktif ? 1 : s.pacu > 0 ? 0.8 : 0.3, 0.08);
    if (!siapGpu) { siapGpu = true; r.compile(adegan, kam); lensa?.siap(); } // semua shader disiapkan di awal, bukan saat pertama muncul
    if (P.cermin) { const hj = hujan.mesh.visible, bk = berkas.mesh.visible; jalan.visible = tanah.visible = debu.mesh.visible = hujan.mesh.visible = berkas.mesh.visible = false; cermin.potret(adegan, kam); jalan.visible = tanah.visible = debu.mesh.visible = true; hujan.mesh.visible = hj; berkas.mesh.visible = bk; }
    r.shadowMap.needsUpdate = atas.castShadow;
    if (pakaiLensa) { aturSinar(); r.setRenderTarget(lensa.utama); r.clear(); r.render(adegan, kam); lensa.tampil(laju, wk, uMalam.value, uSiang.value, uMendung.value, sinarK); } else r.render(adegan, kam);
    gambarBalon(s);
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
    hancur() {
      canvas.removeEventListener('webglcontextrestored', pulihkan);
      lensa?.hancur(); cermin?.hancur(); jalanB.un.uData.value.dispose();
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
