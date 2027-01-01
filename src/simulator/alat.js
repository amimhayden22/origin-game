import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mobilHalus } from './bodi-mobil.js';
import { TEKSTUR } from './aset/tekstur/daftar.js';

// Peralatan bersama untuk membuat aset Simulator Pejabat Konoha: bahan, bentuk, tulisan, dan penggabung mesh.
// Tiap aset menerima `alat` sebagai parameter pertama. Penjelasannya ada di aset/README.md.
const PI = Math.PI;

// Ukuran jalan dalam meter: setengah lebar aspal yang dilalui, batas aspal, dan panjang satu potongan jalan.
export const UKURAN = { JALAN: 5.45, BAHU: 7.2, POTONG: 60 };

export const bidang = (w, h, gambar) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; gambar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
export const acak = (a, b) => a + Math.random() * (b - a);
export const pilih = (a) => a[(Math.random() * a.length) | 0];

// Gabungkan beberapa geometri secara aman (normalisasi non-indexed dan atribut seragam)
export function gabungGeo(daftar, pakaiUV = true) {
  const norm = daftar.map((geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!pakaiUV && g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  const hasil = mergeGeometries(norm, false);
  norm.forEach((g) => g.dispose());
  return hasil;
}

// Satu bahan untuk banyak bagian: warna dari titik, kasar dan logam dari atribut aKL.
const BAHAN = {};
function siapkanBahan() {
  BAHAN.polos = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: 0, clearcoatRoughness: 0.04 }); // clearcoat dinyalakan mesin game di preset Tinggi
  BAHAN.polos.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aKL; varying vec2 vKL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKL = aKL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vKL;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKL.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vKL.y;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\n  radiance *= abs(vKL.x - 0.09) < 0.004 ? 0.42 : 1.0; // cat hitam K 1 tetap pekat\n#endif')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  material.clearcoat *= step(vKL.x, 0.3) * step(0.05, vKL.y) * (abs(vKL.x - 0.09) < 0.004 ? 0.3 : 0.6); // cuma cat mobil yang berlapis bening, bukan ban atau baju\n#endif');
  };
  BAHAN.lampu = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
}
function warnai(g, c, kasar, logam) {
  const n = g.attributes.position.count, w = new Float32Array(n * 3), k = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { w[i * 3] = c.r; w[i * 3 + 1] = c.g; w[i * 3 + 2] = c.b; k[i * 2] = kasar; k[i * 2 + 1] = logam; }
  g.setAttribute('color', new THREE.BufferAttribute(w, 3)); g.setAttribute('aKL', new THREE.BufferAttribute(k, 2)); return g;
}
// Gabungkan semua mesh di dalam grup jadi satu, kecuali yang menyala dan grup di `kecuali`.
export function padatkan(grup, kecuali = []) {
  const geo = [], buang = []; grup.updateMatrixWorld(true); const balik = grup.matrixWorld.clone().invert();
  (function susuri(n) { for (const a of n.children) { if (kecuali.includes(a)) continue; if (a.isMesh && a.material.isMeshStandardMaterial) { const g = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry.clone(); g.deleteAttribute('uv'); g.applyMatrix4(balik.clone().multiply(a.matrixWorld)); geo.push(warnai(g, a.material.color, a.material.roughness, a.material.metalness)); buang.push(a); } susuri(a); } })(grup);
  buang.forEach((a) => a.parent.remove(a)); if (geo.length) grup.add(new THREE.Mesh(mergeGeometries(geo), BAHAN.polos));
}

// Kumpulkan bentuk per bahan lalu gabungkan, supaya satu kendaraan cuma beberapa draw call.
export class Rakit {
  constructor() { this.m = new Map(); }
  tambah(bahan, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    if (!this.m.has(bahan)) this.m.set(bahan, []);
    this.m.get(bahan).push(g); return this;
  }
  // kotak dengan tepi tumpul; yang tipis dibiarkan siku karena tepinya tidak akan kelihatan
  kotak(bahan, w, h, d, x, y, z, rx, ry, rz) { const t = Math.min(w, h, d); return this.tambah(bahan, t < 0.07 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(0.03, t * 0.22)), x, y, z, rx, ry, rz); }
  // kotak bersudut siku, 12 segitiga: untuk benda besar yang jauh atau yang jumlahnya banyak, seperti gedung dan rangka papan jalan
  siku(bahan, w, h, d, x, y, z, rx, ry, rz) { return this.tambah(bahan, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  // kotak bersudut bulat dengan jari-jari r
  bulat(bahan, w, h, d, x, y, z, r = 0.05, rx, ry, rz, halus = 1) { return this.tambah(bahan, new RoundedBoxGeometry(w, h, d, halus, r), x, y, z, rx, ry, rz); }
  // batang meruncing dari titik a ke titik b dengan ujung membulat: lengan, kaki, rangka
  ruas(bahan, a, b, r1, r2 = r1, n = 8) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q), g = new THREE.LatheGeometry([[0, -r1 * 0.9], [r1 * 0.8, -r1 * 0.5], [r1, 0], [r2, l], [r2 * 0.8, l + r2 * 0.5], [0, l + r2 * 0.9]].map(([x, y]) => new THREE.Vector2(x, y)), n);
    return this.tambah(bahan, g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize())).translate(p.x, p.y, p.z));
  }
  // pipa melengkung lewat titik-titik
  pipa(bahan, titik, r, ruas = 8, n = 6) { return this.tambah(bahan, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((t) => new THREE.Vector3(...t))), ruas, r, n)); }
  roda(r, t, x, z, mewah = false) {
    const sisi = x >= 0 ? 1 : -1;
    this.tambah('ban', new THREE.CylinderGeometry(r, r, t, 20), x, r, z, 0, 0, PI / 2)
      .tambah('gelap', new THREE.CylinderGeometry(r * 0.68, r * 0.68, t + 0.015, 16), x, r, z, 0, 0, PI / 2)
      .tambah('velg', new THREE.CylinderGeometry(r * 0.62, r * 0.62, t + 0.025, 16), x, r, z, 0, 0, PI / 2)
      .tambah('gelap', new THREE.CylinderGeometry(r * 0.50, r * 0.50, t + 0.032, 12), x, r, z, 0, 0, PI / 2)
      .tambah('krom', new THREE.CylinderGeometry(r * 0.16, r * 0.16, t + 0.045, 10), x, r, z, 0, 0, PI / 2);
    // Palang velg modern (5 palang untuk mobil mewah/patwal, 3 palang silang untuk NPC)
    const nPalang = mewah ? 5 : 3;
    const xOut = x + sisi * (t * 0.5 + 0.012);
    for (let i = 0; i < nPalang; i++) {
      const ang = (i / nPalang) * PI;
      this.kotak(mewah ? 'krom' : 'velg', 0.022, r * 1.12, mewah ? 0.038 : 0.048, xOut, r, z, ang, 0, 0);
    }
    return this;
  }
  // profil samping [depan, tinggi] ditarik selebar w
  profil(bahan, titik, w, bevel = 0.07) {
    const s = new THREE.Shape(titik.map(([a, b]) => new THREE.Vector2(a, b)));
    const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(PI / 2);
    return this.tambah(bahan, g);
  }
  jadi(bahan) {
    // Semua bahan polos digabung jadi satu mesh (warna, kasar, logam disimpan per titik), semua lampu jadi satu mesh lain.
    const o = new THREE.Group(), polos = [], lampu = [];
    for (const [n, l] of this.m) {
      const b = bahan[n], g = mergeGeometries(l), khusus = b.isMeshPhysicalMaterial || b.side === THREE.DoubleSide || (b.emissive && b.emissive.getHex());
      if (khusus) { o.add(new THREE.Mesh(g, b)); continue; }
      warnai(g, b.color, b.roughness ?? 1, b.metalness ?? 0); (b.isMeshBasicMaterial ? lampu : polos).push(g);
    }
    if (polos.length) o.add(new THREE.Mesh(mergeGeometries(polos), BAHAN.polos));
    if (lampu.length) o.add(new THREE.Mesh(mergeGeometries(lampu), BAHAN.lampu));
    return o;
  }
}

// Gambar tekstur dimuat dulu sebelum panggung dibuat, supaya jalan tidak sempat tampil hitam
// Satu gambar yang gagal karena sinyal dicoba lagi, bukan menggagalkan seluruh mode 3D.
async function muatGambar(n, u, kali = 4) {
  for (let k = 1; ; k++) {
    const i = new Image();
    try { await new Promise((ya, gagal) => { i.onload = ya; i.onerror = () => gagal(new Error('tekstur ' + n)); i.src = u; }); return i; }
    catch (e) { if (k >= kali) throw e; await new Promise((o) => setTimeout(o, 500 * k)); }
  }
}
export async function muatTekstur(lapor = () => {}) {
  const hasil = {}, semua = Object.entries(TEKSTUR); let sudah = 0; await Promise.all(semua.map(async ([n, u]) => { hasil[n] = await muatGambar(n, u); lapor(++sudah / semua.length); })); return hasil;
}

// citra = hasil muatTekstur(), anisotropi = batas dari kartu grafis, mutu = nama preset di mutu.js: 'rendah', 'sedang', atau 'tinggi'
export function buatAlat({ citra = {}, anisotropi = 1, mutu = 'sedang' } = {}) {
  siapkanBahan();
  const tekstur = (n, warna, ax, ay, aniso = 8) => { const t = new THREE.Texture(citra[n]); t.colorSpace = warna ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ax, ay); t.anisotropy = Math.min(aniso, anisotropi); t.needsUpdate = true; return t; };
  // Gambar pendar, sorot lampu, dan bayangan dihitung langsung sebagai data, bukan lewat kanvas 2D:
  // di Safari iPhone hasil kanvas transparan bisa berbintik, dan efek blur-nya tidak didukung.
  const alfaTex = (w, h, f) => {
    const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(255 * Math.min(1, Math.max(0, f((i + 0.5) / w, (j + 0.5) / h)))); }
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  };
  const landai = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pijarTex = alfaTex(128, 128, (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return r >= 1 ? 0 : r < 0.25 ? 1 - r * 2.2 : 0.45 * (1 - (r - 0.25) / 0.75); });
  const pijar = (warna, ukuran, op = 1, kabut = true) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: pijarTex, color: warna, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: kabut })); p.scale.setScalar(ukuran); return p; };

  const beriBayang = (g) => g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.material.isMeshBasicMaterial) m.castShadow = m.receiveShadow = true; });
  const std = (color, roughness = 0.6, metalness = 0, lain = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...lain });
  // Bahan kusam yang ringan (daun, kayu, trotoar, rumput): tanpa pantulan, cahaya sekitarnya cukup satu warna
  const uSekitar = { value: new THREE.Color() }, uTembus = { value: new THREE.Color() }, uHalus = { value: 1 }; // uTembus = cahaya matahari yang menembus daun, uHalus = 1 saat gambar punya penghalus tepi (MSAA)
  const kusam = (color, lain = {}, tambahan) => { const m = new THREE.MeshLambertMaterial({ color, ...lain }); m.onBeforeCompile = (s) => { s.uniforms.uSekitar = uSekitar; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSekitar;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uSekitar;'); tambahan?.(s); }; if (tambahan) m.customProgramCacheKey = () => 'daun' + tambahan.kuat + (lain.map?.image?.width ?? 0); return m; };
  const nyala = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  // Peta permukaan dari gambar warnanya: RGB = arah permukaan (normal map), A = kekasaran. Bagian gelap dianggap cekung.
  // Dihitung saat memuat, jadi pemain tidak mengunduh gambar tambahan. kasar = [bagian gelap, bagian terang].
  const timbul = (sumber, { kuat = 2, kasar = [0.98, 0.7], ukur = 512 } = {}) => {
    if (mutu === 'rendah' || !sumber?.width) return null;
    const w = Math.min(ukur, sumber.width), h = Math.min(ukur, sumber.height), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(sumber, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data; if (d.length < w * h * 4) return null; const t = new Float32Array(w * h), o = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) t[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const at = (a, b) => t[((b + h) % h) * w + ((a + w) % w)], nx = -(at(i + 1, j) - at(i - 1, j)) * kuat, ny = (at(i, j + 1) - at(i, j - 1)) * kuat, q = 1 / Math.hypot(nx, ny, 1), k = ((h - 1 - j) * w + i) * 4;
      o[k] = (nx * q * 0.5 + 0.5) * 255; o[k + 1] = (ny * q * 0.5 + 0.5) * 255; o[k + 2] = (q * 0.5 + 0.5) * 255; o[k + 3] = (kasar[0] + (kasar[1] - kasar[0]) * Math.min(1, t[j * w + i] * 1.25)) * 255;
    }
    const p = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); p.wrapS = p.wrapT = THREE.RepeatWrapping; p.magFilter = THREE.LinearFilter; p.minFilter = THREE.LinearMipmapLinearFilter; p.generateMipmaps = true; p.anisotropy = Math.min(4, anisotropi); p.needsUpdate = true; return p;
  };
  // Bahan PBR untuk tanah, batu, dan beton: bertekstur timbul, kilapnya beragam, dan memantulkan langit. Di preset Rendah pakai versi kusamnya.
  const permukaan = (color, { map, kuat, kasar, ...lain }) => {
    const ringan = kusam(color, { map, ...lain }), normalMap = timbul(map.image, { kuat, kasar }); if (!normalMap) return ringan;
    const m = std(color, 1, 0, { map, normalMap, envMapIntensity: 0.75, ...lain }); m.userData.ringan = ringan;
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = texture2D(normalMap, vNormalMapUv).a;'); }; m.customProgramCacheKey = () => 'permukaan'; return m;
  };
  const B = {
    ban: std('#12141c', 0.92),
    velg: std('#d6deec', 0.24, 0.92),
    kaca: std('#4b5563', 0.05, 0.95),
    kacaAtap: std('#3a434f', 0.05, 0.95),
    gelap: std('#151926', 0.58, 0.28),
    grille: std('#0d1018', 0.42, 0.65),
    krom: std('#eef3fc', 0.12, 1.0, { envMapIntensity: 1.4 }),
    ekor: nyala('#ff2636'),
    ekorBar: nyala('#ff1a2c'),
    depan: nyala('#fff7e6'),
    drl: nyala('#eaf4ff'),
    sein: nyala('#ffae2b'),
    putih: std('#e3e6ec', 0.26, 0.1),
    putihMewah: std('#dfe3ea', 0.2, 0.12),
    biru: std('#1f4ec2', 0.26, 0.32),
    biruPol: std('#15368a', 0.22, 0.42),
    hitam: std('#0a0e1c', 0.09, 0.66),
    kulit: std('#d39a72', 0.8), celana: std('#232a45', 0.8), jaket: std('#e8743a', 0.8), jaketP: std('#1f2f5c', 0.72),
    rompiP: std('#d6ee36', 0.55, 0.05, { emissive: '#6f8214', emissiveIntensity: 0.25 }),
    kuningPol: std('#e2f038', 0.4, 0.1, { emissive: '#6a7812', emissiveIntensity: 0.25 }),
    sarung: std('#181c28', 0.85), sepatu: std('#14161e', 0.78), helm: std('#f3f5fb', 0.22, 0.08), helmWarga: std('#262c3d', 0.28, 0.1),
    aspal: std('#737b83', 0.6, 0.35), merah: std('#e23b45', 0.7, 0, { side: THREE.DoubleSide }), kain: std('#ffffff', 0.7, 0, { side: THREE.DoubleSide }),
  };
  const cat = (w) => ({ ...B, cat: std(w, 0.22, 0.42, { envMapIntensity: 1.15 }) });

  const bayangTex = alfaTex(64, 128, (u, v) => landai(0.04, 0.38, u) * landai(0.04, 0.38, 1 - u) * landai(0.03, 0.22, v) * landai(0.03, 0.22, 1 - v));
  const bayang = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.75, d * 1.32), new THREE.MeshBasicMaterial({ map: bayangTex, transparent: true, opacity: 0.6, depthWrite: false, color: '#05070f' })); m.rotation.x = -PI / 2; m.position.y = 0.02; return m; };
  const tulisan = (t, w, h, latar, warna, font, bingkai) => new THREE.MeshBasicMaterial({ toneMapped: false, color: '#d6d6d6', // sedikit diredupkan supaya tulisannya tidak pudar kena pendar
    map: bidang(w, h, (x) => { x.fillStyle = latar; x.fillRect(0, 0, w, h); if (bingkai) { x.strokeStyle = bingkai; x.lineWidth = h * 0.07; x.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14); } x.fillStyle = warna; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h * 0.54); }) });

  const alis = (a, b, c) => (t) => a + (b - a) * t + c * Math.sin(t * PI);

  // Buat sekali, pakai berkali-kali: untuk bentuk, bahan, dan tulisan yang dipakai banyak salinan aset.
  const simpanan = new Map(), sekali = (kunci, buat) => { if (!simpanan.has(kunci)) simpanan.set(kunci, buat()); return simpanan.get(kunci); };

  return { PI, UKURAN, mutu, acak, pilih, sekali, mergeGeometries, gabungGeo, Rakit, padatkan, mobilHalus, alis, bidang, tulisan, tekstur, alfaTex, landai, pijarTex, pijar, bayang, beriBayang, std, kusam, permukaan, timbul, nyala, uSekitar, uTembus, uHalus, B, cat, BAHAN };
}
