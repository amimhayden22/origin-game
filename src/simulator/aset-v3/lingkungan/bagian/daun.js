// Bahan dan bentuk bersama untuk semua pohon (V3 · threejs-skills r188):
// - cabangLengkung: TubeGeometry meruncing di sepanjang CatmullRomCurve3 (batang & dahan organik mulus)
// - bahanKayu: MeshStandardMaterial dengan peta warna sRGB + bumpMap NoColorSpace (threejs-textures)
// - bahanDaun: shader daun bergoyang dengan translusensi hangat di pucuk + customProgramCacheKey unik V3
import * as THREE from 'three';

// Angin untuk semua pohon. Diisi mesin game tiap frame; 0 kalau gerak minim aktif.
export const anginPohon = (alat) => alat.sekali('anginPohon', () => ({ value: 0 }));

// Pipa organik melengkung & meruncing mulus di sepanjang kurva CatmullRomCurve3
export function cabangLengkung(titik, rBawah, rAtas, segPanjang = 7, segKeliling = 6) {
  const kurva = new THREE.CatmullRomCurve3(titik.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const g = new THREE.TubeGeometry(kurva, segPanjang, 1, segKeliling, false);
  const pos = g.attributes.position, pusat = new THREE.Vector3(), p = new THREE.Vector3();
  const ring = segKeliling + 1;
  for (let i = 0; i <= segPanjang; i++) {
    const t = i / segPanjang;
    kurva.getPointAt(t, pusat);
    // pangkal sedikit mengembang seperti banir akar kalau t sangat kecil
    const r = rBawah + (rAtas - rBawah) * t;
    for (let j = 0; j < ring; j++) {
      const idx = i * ring + j;
      p.fromBufferAttribute(pos, idx).sub(pusat).multiplyScalar(r).add(pusat);
      pos.setXYZ(idx, p.x, p.y, p.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

// Bahan daun yang bergoyang + gradasi cahaya tajuk & semburat hangat pucuk (subsurface scatter ringan)
export function bahanDaun(alat, warna, lain, kuat = 0.045) {
  const { kusam } = alat, uAnginPohon = anginPohon(alat);
  const goyang = (shader) => {
    shader.uniforms.uWindTime = uAnginPohon;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;\nvarying float vTinggiDaun;\nvarying float vJariDaun;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTinggiDaun = position.y;
        vJariDaun = length(position.xz);
        vec4 instPos = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          instPos = instanceMatrix * instPos;
        #endif
        float ph = uWindTime * 1.65 + instPos.x * 0.45 + instPos.z * 0.25 + position.y * 0.85;
        float amp = max(0.0, position.y - 1.5) * ${kuat.toFixed(4)};
        transformed.x += sin(ph) * amp;
        transformed.z += cos(ph * 0.82) * amp * 0.65;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTinggiDaun;\nvarying float vJariDaun;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float atas = smoothstep(3.0, 7.6, vTinggiDaun);
        float luar = smoothstep(0.6, 2.6, vJariDaun);
        diffuseColor.rgb *= mix(0.72, 1.18, atas);
        diffuseColor.rgb += vec3(0.06, 0.055, 0.01) * atas * (0.45 + 0.55 * luar);`);
  };
  goyang.kuat = `${kuat}_v3`;
  return kusam(warna, lain, goyang);
}

// Kulit kayu tropis PBR dengan albedo sRGB + bumpMap relief NoColorSpace (threejs-textures r188)
export const bahanKayu = (alat) => alat.sekali('bahanKayuV3', () => {
  const { acak, bidang } = alat;
  const kulitTex = bidang(256, 256, (x, w, h) => {
    x.fillStyle = '#534033'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const r = Math.random();
      x.fillStyle = r < 0.48 ? 'rgba(26,17,12,0.44)' : r < 0.84 ? 'rgba(138,114,92,0.26)' : 'rgba(84,106,72,0.18)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(1.5, 4.8), acak(18, 68));
    }
    for (let i = 0; i < 70; i++) {
      x.fillStyle = 'rgba(20,14,10,0.30)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(5, 16), acak(1.5, 3.5));
    }
  });
  kulitTex.wrapS = kulitTex.wrapT = THREE.RepeatWrapping;

  // bumpMap skalar harus tetap NoColorSpace (bukan sRGB)
  const bumpTex = bidang(128, 256, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      x.fillStyle = Math.random() < 0.5 ? 'rgba(20,20,20,0.55)' : 'rgba(230,230,230,0.35)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(1.5, 4), acak(16, 62));
    }
  });
  bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;

  return new THREE.MeshStandardMaterial({
    color: '#ffffff', map: kulitTex, bumpMap: bumpTex, bumpScale: 0.05,
    roughness: 0.92, metalness: 0.0, dithering: true,
  });
});

// Tekstur gugusan daun majemuk tropis berlapis
export const teksturDaun = (alat) => alat.sekali('teksturDaunV3', () => {
  const { PI, acak, pilih, bidang } = alat;
  return bidang(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) {
      const a = Math.random() * PI * 2, rad = Math.pow(Math.random(), 0.62) * 96;
      const cx = w / 2 + Math.cos(a) * rad, cy = h / 2 + Math.sin(a) * rad;
      x.save(); x.translate(cx, cy); x.rotate(Math.random() * PI);
      x.fillStyle = pilih(['#1d452d', '#255236', '#204a32']);
      x.beginPath(); x.ellipse(0, 0, acak(13, 24), acak(6.5, 12.5), 0, 0, PI * 2); x.fill();
      x.restore();
    }
    for (let i = 0; i < 64; i++) {
      const a = Math.random() * PI * 2, rad = Math.pow(Math.random(), 0.68) * 95;
      const cx = w / 2 + Math.cos(a) * rad, cy = h / 2 + Math.sin(a) * rad;
      x.save(); x.translate(cx, cy); x.rotate(Math.random() * PI);
      x.fillStyle = pilih(['#326d45', '#3e7e4e', '#4b8f55', '#5da35c']);
      x.beginPath(); x.ellipse(0, 0, acak(9, 20), acak(4.5, 10), 0, 0, PI * 2); x.fill();
      x.restore();
    }
  });
});

// Rumpun daun dari beberapa gumpalan tak beraturan. c = pusat, r = jari-jari tiap sumbu.
export function rumpunOrganik({ PI }, cx, cy, cz, rx, ry, rz, jumlah = 5) {
  const out = [];
  for (let i = 0; i < jumlah; i++) {
    const g = new THREE.DodecahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const vx = pos.getX(v), vy = pos.getY(v), vz = pos.getZ(v);
      const n = 0.78 + 0.32 * Math.sin(vx * 4.7 + i * 2.1) * Math.cos(vy * 5.3 - vz * 4.1);
      pos.setXYZ(v, vx * n, vy * n, vz * n);
    }
    g.computeVertexNormals();
    const ang = (i / jumlah) * PI * 2 + 0.3;
    const dist = i === 0 ? 0 : 0.48;
    g.scale(rx * (i === 0 ? 0.85 : 0.62), ry * (i === 0 ? 0.82 : 0.58), rz * (i === 0 ? 0.85 : 0.62));
    g.translate(cx + Math.cos(ang) * rx * dist, cy + (i === 0 ? ry * 0.25 : (i % 2 ? -0.1 : 0.12)), cz + Math.sin(ang) * rz * dist);
    out.push(g);
  }
  return out;
}
