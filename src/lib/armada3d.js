import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { belah } from '../simulator/aset/kendaraan/bagian/potong.js';
import { lapisDalam } from '../simulator/aset/kendaraan/bagian/pintu-sopir.js';

// Armada lalu lintas. Kemacetan bisa berisi 40 kendaraan, dan kalau tiap bagiannya digambar sendiri-sendiri jadinya ratusan perintah gambar.
// Di sini cat, bodi, dan lampu semua kendaraan dikumpulkan ke beberapa BatchedMesh, jadi jumlah perintahnya tetap berapa pun ramainya jalan.
//
// contoh(jenis, model)  = daftarkan satu model jadi; bentuknya disimpan dan dipakai berkali-kali. warna = pilihan cat, kosong = cat aslinya
// siapkan()             = panggil sekali setelah semua contoh terdaftar
// pintu(m, t)           = buka pintu sopirnya, t 0 sampai 1. Cuma satu kendaraan yang pintunya bisa terbuka di satu waktu, 0 = tutup
// baru(jenis)           = satu kendaraan: Group kosong yang digerakkan mesin game, gambarnya menyusul lewat perbarui()
const JAUH = -48, SEL = 0.1; // lewat dari 48 m di depan, bentuknya diganti versi ringkas (titik yang berdekatan 10 cm disatukan)

// Versi ringkas: titik dalam satu sel 10 cm dipindah ke rata-ratanya, lalu segitiga yang jadi gepeng dibuang.
function ringkas(geo) {
  const p = geo.attributes.position.array, n = p.length / 3, sel = new Int32Array(n), peta = new Map(), isi = [];
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], kunci = Math.round(x / SEL) + 512 + (Math.round(y / SEL) + 512) * 1024 + (Math.round(z / SEL) + 512) * 1048576;
    let j = peta.get(kunci); if (j === undefined) { peta.set(kunci, j = isi.length); isi.push([0, 0, 0, 0]); } const c = isi[j]; c[0] += x; c[1] += y; c[2] += z; c[3]++; sel[i] = j;
  }
  const pakai = []; for (let i = 0; i < n; i += 3) if (sel[i] !== sel[i + 1] && sel[i + 1] !== sel[i + 2] && sel[i] !== sel[i + 2]) pakai.push(i, i + 1, i + 2);
  const g = new THREE.BufferGeometry();
  for (const [nama, a] of Object.entries(geo.attributes)) {
    const w = a.itemSize, b = new Float32Array(pakai.length * w);
    pakai.forEach((i, q) => { if (nama === 'position') { const c = isi[sel[i]]; b[q * 3] = c[0] / c[3]; b[q * 3 + 1] = c[1] / c[3]; b[q * 3 + 2] = c[2] / c[3]; } else for (let e = 0; e < w; e++) b[q * w + e] = a.array[i * w + e]; });
    g.setAttribute(nama, new THREE.BufferAttribute(b, w));
  }
  return g;
}

// Bidang yang selalu menghadap kamera, seperti Sprite tapi bisa digambar banyak sekaligus
export function menghadapKamera(bahan) {
  bahan.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); gl_Position = projectionMatrix * mvPosition;'); };
  bahan.customProgramCacheKey = () => 'menghadapKamera'; return bahan;
}

export function buatArmada(alat, { adegan, bahanSorot, bahanEkor, maks = 72 }) {
  const { BAHAN, PI } = alat, tiru = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; };
  const catKilat = (kasar, logam) => new THREE.MeshPhysicalMaterial({ roughness: kasar, metalness: logam, clearcoat: 0.9, clearcoatRoughness: 0.09, dithering: true });
  const polos = tiru(BAHAN.polos), lampu = tiru(BAHAN.lampu); lampu.color = BAHAN.lampu.color; // warnanya satu objek, jadi ikut terang-redupnya lampu lain
  const WADAH = { cat: { bahan: catKilat(0.24, 0.36) }, catTebal: { bahan: catKilat(0.28, 0.2) }, polos: { bahan: polos }, lampu: { bahan: lampu } };
  for (const w of Object.values(WADAH)) w.geo = [];
  const jenisnya = new Map(), armada = [], O = new THREE.Object3D(), M = new THREE.Matrix4(); let bayang = null, sorot, ekor;

  function contoh(kunci, m, { ujung, motor, warna }) {
    m.updateMatrixWorld(true); const bagian = [], cat = new THREE.Color(), orang = m.userData.pengendara, diOrang = (c) => { for (; c; c = c.parent) if (c === orang) return true; return false; }; let alas = null; const semua = []; m.traverse((c) => { if (c.isMesh) semua.push(c); });
    for (const c of semua) {
      const b = c.material, w = b === BAHAN.polos ? 'polos' : b === BAHAN.lampu ? 'lampu' : b.isMeshPhysicalMaterial ? (b.metalness < 0.25 ? 'catTebal' : 'cat') : null;
      if (w) { if (w.startsWith('cat')) cat.copy(b.color); const geo = c.geometry.applyMatrix4(c.matrixWorld), g = WADAH[w].geo; g.push(geo, ringkas(geo)); bagian.push({ w, no: g.length - 2, orang: diOrang(c), geo }); c.parent.remove(c); }
      else if (b.isMeshBasicMaterial && b.transparent && !b.depthWrite) { bayang ??= b; const { width, height } = c.geometry.parameters; alas = [width, height]; c.parent.remove(c); } // bayangan di kolong
    }
    lubangi(bagian, m.userData.pintu); for (const b of bagian) delete b.geo;
    if (!jenisnya.has(kunci)) jenisnya.set(kunci, { daftar: [], ke: 0 }); jenisnya.get(kunci).daftar.push({ bagian, warna, cat, alas, ujung, motor, sisa: m.children.filter((c) => c !== orang), ciri: m.userData.ciri, pintu: m.userData.pintu, adaOrang: !!orang });
  }
  // Bentuk kedua untuk kendaraan yang pintunya terbuka: kulitnya berlubang dan kelihatan isi kabinnya. Daun pintunya jadi bentuk sendiri yang diputar di engselnya.
  function lubangi(bagian, P) {
    if (!P) return; const daun = [], simpan = (w, g) => WADAH[w].geo.push(g) - 1;
    for (const b of bagian) if (b.w !== 'lampu') { const [dalam, luar] = belah(b.geo, P.bidang), bagi = dalam ? P.kulit.map((q) => belah(dalam, q)[0]).filter(Boolean) : []; if (!bagi.length) continue; const d = bagi.length > 1 ? mergeGeometries(bagi) : bagi[0]; daun.push(d); b.luar = luar; b.d = d; }
    const p = bagian.find((b) => b.w === 'polos'); if (!p?.luar || !daun.length) return;
    p.luar = mergeGeometries([p.luar, P.isi]); p.d = mergeGeometries([p.d, lapisDalam(daun, p.geo, P.trim, 0.042, P)]);
    for (const b of bagian) if (b.luar) { b.bolong = simpan(b.w, b.luar); b.daun = simpan(b.w, b.d); delete b.luar; delete b.d; }
  }
  function siapkan() {
    for (const w of Object.values(WADAH)) {
      const n = w.geo.reduce((a, g) => a + g.attributes.position.count, 0); w.mesh = new THREE.BatchedMesh(maks, n, 0, w.bahan); w.mesh.frustumCulled = false; w.mesh.sortObjects = false; w.id = w.geo.map((g) => { const i = w.mesh.addGeometry(g); g.dispose(); return i; }); w.geo = null;
      w.mesh.castShadow = w.mesh.receiveShadow = w !== WADAH.lampu; adegan.add(w.mesh);
    }
    const datar = (b, lapis) => { const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), b, maks); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.count = 0; q.layers.set(lapis); adegan.add(q); return q; };
    for (const w of Object.values(WADAH)) if (w !== WADAH.lampu) { w.daun = w.mesh.addInstance(0); w.mesh.setVisibleAt(w.daun, false); }
    bayang = datar(bayang, 1); sorot = datar(bahanSorot, 1); ekor = datar(bahanEkor, 0);
  }
  function baru(kunci) {
    const J = jenisnya.get(kunci), c = J.daftar[(Math.random() * J.daftar.length) | 0], m = new THREE.Group(), warna = c.warna ? new THREE.Color(alat.pilih(c.warna)) : c.cat; let orang = null;
    for (const q of c.sisa) m.add(q.clone()); if (c.adaOrang) m.add(orang = new THREE.Group());
    const isi = c.bagian.map((b) => { const w = WADAH[b.w]; if (w.mesh.instanceCount >= w.mesh.maxInstanceCount) w.mesh.setInstanceCount(Math.ceil(w.mesh.maxInstanceCount * 1.5)); const id = w.mesh.addInstance(w.id[b.no]); w.mesh.setVisibleAt(id, false); if (b.w.startsWith('cat')) w.mesh.setColorAt(id, warna); return { mesh: w.mesh, id, w, dekat: w.id[b.no], jauh: w.id[b.no + 1], bolong: w.id[b.bolong], daun: w.id[b.daun], orang: b.orang, tampak: false }; });
    Object.assign(m.userData, { pj: c.ujung, pintu: c.pintu }, orang && { pengendara: orang, ciri: c.ciri }); armada.push({ m, c, isi, orang, bentuk: 'dekat' }); adegan.add(m); return m;
  }
  let terbuka = null, daunK = 0; const E = new THREE.Matrix4(), cD = new THREE.Color();
  function pintu(m, t) {
    const k = t > 0 && m?.visible ? armada.find((q) => q.m === m) : null, ada = k?.c.pintu ? k : null; daunK = t;
    if (ada !== terbuka) { for (const w of Object.values(WADAH)) if (w.daun !== undefined) w.mesh.setVisibleAt(w.daun, false); terbuka = ada; if (ada) for (const q of ada.isi) if (q.daun !== undefined) { const id = q.w.daun; q.mesh.setGeometryIdAt(id, q.daun); if (q.mesh !== WADAH.polos.mesh) { q.mesh.getColorAt(q.id, cD); q.mesh.setColorAt(id, cD); } q.mesh.setVisibleAt(id, true); } }
  }
  const tata = (q, n, m, x, y, z, rx, sx, sy) => { O.position.set(x, y, z); O.rotation.set(rx, 0, 0); O.scale.set(sx, sy, 1); O.updateMatrix(); q.setMatrixAt(n, O.matrix.premultiply(m.matrix)); };
  // dipanggil tepat sebelum menggambar, setelah semua Group-nya selesai digerakkan
  function perbarui() {
    if (terbuka) { const [x, z] = terbuka.c.pintu.engsel, m = terbuka.m; if (!m.visible) pintu(null, 0); else { m.updateMatrix(); O.position.set(x, 0, z); O.rotation.set(0, 1.2 * daunK, 0); O.scale.set(1, 1, 1); O.updateMatrix(); E.copy(m.matrix).multiply(O.matrix).multiply(M.makeTranslation(-x, 0, -z)); for (const q of terbuka.isi) if (q.daun !== undefined) q.mesh.setMatrixAt(q.w.daun, E); } }
    let n = 0; for (const k of armada) {
      const { m, c } = k, bentuk = k === terbuka ? 'bolong' : m.position.z < JAUH ? 'jauh' : 'dekat'; if (m.visible) m.updateMatrix();
      for (const q of k.isi) {
        const tampak = m.visible && (!q.orang || k.orang.visible); if (tampak !== q.tampak) q.mesh.setVisibleAt(q.id, q.tampak = tampak); if (!tampak) continue;
        q.mesh.setMatrixAt(q.id, m.matrix);
      }
      if (!m.visible) continue; if (bentuk !== k.bentuk) { k.bentuk = bentuk; for (const q of k.isi) q.mesh.setGeometryIdAt(q.id, q[bentuk] ?? q.dekat); }
      if (n >= bayang.instanceMatrix.count) continue;
      tata(bayang, n, m, 0, 0.02, 0, -PI / 2, ...c.alas); tata(sorot, n, m, 0, 0.035, -c.ujung - 5.4, -PI / 2, c.motor ? 2.6 : 4.8, 11); tata(ekor, n, m, 0, 0.78, c.ujung + 0.15, 0, c.motor ? 1.3 : 3.6, 1.5); n++;
    }
    for (const q of [bayang, sorot, ekor]) { q.count = n; q.visible = n > 0; q.instanceMatrix.needsUpdate = true; }
  }
  // Untuk pantulan di aspal basah: kendaraan yang jauh tidak ikut dicerminkan, pantulannya sudah lebur dengan kabut
  const umpetJauh = (ya) => { for (const k of armada) if (k.bentuk === 'jauh' && k.m.visible) for (const q of k.isi) if (q.tampak) q.mesh.setVisibleAt(q.id, !ya); };
  return { contoh, siapkan, baru, pintu, perbarui, umpetJauh, polos, get kilap() { return [WADAH.cat.mesh, WADAH.catTebal.mesh]; }, hancur() { for (const w of Object.values(WADAH)) w.mesh?.dispose(); } };
}
