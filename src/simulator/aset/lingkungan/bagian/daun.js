// Bahan dan bentuk bersama untuk semua pohon: kulit kayu, daun yang digoyang angin, dan rumpun daun.
import * as THREE from 'three';

// Angin untuk semua pohon. Diisi mesin game tiap frame; 0 kalau gerak minim aktif.
export const anginPohon = (alat) => alat.sekali('anginPohon', () => ({ value: 0 }));

// Bahan daun yang bergoyang. kuat = seberapa jauh goyangannya, makin tinggi letak daunnya makin jauh.
export function bahanDaun(alat, warna, lain, kuat = 0.045) {
  const { kusam } = alat, uAnginPohon = anginPohon(alat);
  const goyang = (shader) => {
    shader.uniforms.uWindTime = uAnginPohon;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 instPos = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          instPos = instanceMatrix * instPos;
        #endif
        float ph = uWindTime * 1.65 + instPos.x * 0.45 + instPos.z * 0.25 + position.y * 0.85;
        float amp = max(0.0, position.y - 1.5) * ${kuat.toFixed(4)};
        transformed.x += sin(ph) * amp;
        transformed.z += cos(ph * 0.82) * amp * 0.65;`);
  };
  goyang.kuat = kuat; return kusam(warna, lain, goyang);
}

export const bahanKayu = (alat) => alat.sekali('bahanKayu', () => {
  const { acak, bidang, kusam } = alat;
  const kulitKayuTex = bidang(128, 256, (x, w, h) => {
    x.fillStyle = '#4f3b2f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      x.fillStyle = Math.random() < 0.5 ? 'rgba(25,16,12,0.38)' : 'rgba(128,104,84,0.22)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(1.5, 4), acak(18, 55));
    }
  });
  kulitKayuTex.wrapS = kulitKayuTex.wrapT = THREE.RepeatWrapping;
  return kusam('#ffffff', { map: kulitKayuTex });
});

export const teksturDaun = (alat) => alat.sekali('teksturDaun', () => {
  const { PI, acak, pilih, bidang } = alat;
  return bidang(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * PI * 2, rad = Math.pow(Math.random(), 0.65) * 95;
      const cx = w / 2 + Math.cos(a) * rad, cy = h / 2 + Math.sin(a) * rad;
      x.save(); x.translate(cx, cy); x.rotate(Math.random() * PI);
      x.fillStyle = pilih(['#2c5d3f', '#387049', '#254d35', '#447d50']);
      x.beginPath(); x.ellipse(0, 0, acak(12, 24), acak(6, 13), 0, 0, PI * 2); x.fill();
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
      const n = 0.78 + 0.34 * Math.sin(vx * 4.7 + i * 2.1) * Math.cos(vy * 5.3 - vz * 4.1);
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
