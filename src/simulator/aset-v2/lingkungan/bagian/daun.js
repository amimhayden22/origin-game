// Bahan dan bentuk bersama untuk semua pohon: kulit kayu, daun yang digoyang angin, dan rumpun daun.
import * as THREE from 'three';

// Angin untuk semua pohon. Diisi mesin game tiap frame; 0 kalau gerak minim aktif.
export const anginPohon = (alat) => alat.sekali('anginPohon', () => ({ value: 0 }));

// Bahan daun yang bergoyang + gradasi cahaya tajuk halus (bagian bawah sedikit teduh, pucuk lebih cerah).
export function bahanDaun(alat, warna, lain, kuat = 0.045) {
  const { kusam } = alat, uAnginPohon = anginPohon(alat);
  const goyang = (shader) => {
    shader.uniforms.uWindTime = uAnginPohon;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;\nvarying float vTinggiDaun;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTinggiDaun = position.y;
        vec4 instPos = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          instPos = instanceMatrix * instPos;
        #endif
        float ph = uWindTime * 1.65 + instPos.x * 0.45 + instPos.z * 0.25 + position.y * 0.85;
        float amp = max(0.0, position.y - 1.5) * ${kuat.toFixed(4)};
        transformed.x += sin(ph) * amp;
        transformed.z += cos(ph * 0.82) * amp * 0.65;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTinggiDaun;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(0.76, 1.18, smoothstep(3.2, 7.6, vTinggiDaun));');
  };
  goyang.kuat = `${kuat}_baru`; return kusam(warna, lain, goyang);
}

// Kulit kayu tropis beralur halus dengan nuansa retakan gelap & sorotan lumut samar
export const bahanKayu = (alat) => alat.sekali('bahanKayu', () => {
  const { acak, bidang, kusam } = alat;
  const kulitKayuTex = bidang(256, 256, (x, w, h) => {
    x.fillStyle = '#534033'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const r = Math.random();
      x.fillStyle = r < 0.48 ? 'rgba(26,17,12,0.42)' : r < 0.84 ? 'rgba(136,112,90,0.24)' : 'rgba(84,104,72,0.16)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(1.5, 4.8), acak(18, 66));
    }
    for (let i = 0; i < 70; i++) {
      x.fillStyle = 'rgba(20,14,10,0.28)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(5, 16), acak(1.5, 3.5));
    }
  });
  kulitKayuTex.wrapS = kulitKayuTex.wrapT = THREE.RepeatWrapping;
  return kusam('#ffffff', { map: kulitKayuTex });
});

// Tekstur gugusan daun majemuk tropis dengan variasi bayangan dalam & pucuk terang
export const teksturDaun = (alat) => alat.sekali('teksturDaun', () => {
  const { PI, acak, pilih, bidang } = alat;
  return bidang(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    // lapisan bayangan dalam dulu
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * PI * 2, rad = Math.pow(Math.random(), 0.62) * 96;
      const cx = w / 2 + Math.cos(a) * rad, cy = h / 2 + Math.sin(a) * rad;
      x.save(); x.translate(cx, cy); x.rotate(Math.random() * PI);
      x.fillStyle = pilih(['#1f4730', '#275538', '#224c34']);
      x.beginPath(); x.ellipse(0, 0, acak(13, 25), acak(7, 13), 0, 0, PI * 2); x.fill();
      x.restore();
    }
    // lapisan daun tengah & pucuk lebih segar
    for (let i = 0; i < 56; i++) {
      const a = Math.random() * PI * 2, rad = Math.pow(Math.random(), 0.68) * 94;
      const cx = w / 2 + Math.cos(a) * rad, cy = h / 2 + Math.sin(a) * rad;
      x.save(); x.translate(cx, cy); x.rotate(Math.random() * PI);
      x.fillStyle = pilih(['#326c45', '#3e7c4d', '#498b54', '#589c59']);
      x.beginPath(); x.ellipse(0, 0, acak(10, 21), acak(5, 10.5), 0, 0, PI * 2); x.fill();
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
