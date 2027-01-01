// ASET (V4): tomat yang dilempar asasin, badannya berlekuk dengan kelopak hijau dan tangkai. Lebar sekitar 0,4 m.
// Titik nol di tengah. Mesin game yang menggerakkan dan memutarnya. Ukurannya sengaja dibesarkan supaya kelihatan saat melayang.
import * as THREE from 'three';

export default function tomat(alat) {
  const { PI, padatkan, sekali, std, mergeGeometries } = alat;
  const { buah, kelopak, tangkai } = sekali('tomatV4', () => {
    // buah: 11 baris x 20 sisi, berlekuk lima dan cekung di pangkal tangkainya
    const titik = [], sisi = [], S = 20, R = 11;
    for (let j = 0; j <= R; j++) {
      for (let i = 0; i < S; i++) {
        const t = (j / R) * PI, y = Math.cos(t), r = Math.sin(t), a = (i / S) * PI * 2, lekuk = 1 - 0.085 * (1 - Math.abs(Math.sin(a * 2.5))) * (0.35 + 0.65 * Math.max(0, y));
        titik.push(Math.cos(a) * r * lekuk * 0.2, (y * 0.84 - 0.2 * Math.max(0, 1 - r * 1.9) * (y > 0 ? 1 : -0.4)) * 0.2, Math.sin(a) * r * lekuk * 0.2);
        if (j < R) { const k = j * S + i, l = j * S + ((i + 1) % S); if (j) sisi.push(k, l, k + S); if (j < R - 1) sisi.push(l, l + S, k + S); }
      }
    }
    const buah = new THREE.BufferGeometry(); buah.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); buah.setIndex(sisi); buah.computeVertexNormals();
    // lima daun kelopak yang ujungnya melengkung ke bawah mengikuti buah, digambar dua sisi
    const daun = Array.from({ length: 5 }, (_, i) => {
      const baris = [[0.012, 0.022, 0.128], [0.06, 0.03, 0.15], [0.115, 0.021, 0.148], [0.158, 0.002, 0.13]], t = [], s = [];
      for (const [r, w, y] of baris) t.push(-w, y, r, 0, y + 0.012, r, w, y, r);
      for (let j = 0; j < 3; j++) for (const k of [0, 1]) { const a = j * 3 + k; s.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a, a + 1, a + 3, a + 1, a + 4, a + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); g.setIndex(s);
      const u = g.toNonIndexed(); u.computeVertexNormals(); return u.rotateY((i / 5) * PI * 2 + 0.3);
    });
    return { buah, kelopak: mergeGeometries(daun), tangkai: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.12, 0], [0.004, 0.17, 0.002], [0.022, 0.21, 0.008]].map((q) => new THREE.Vector3(...q))), 3, 0.013, 6) };
  });
  const g = new THREE.Group(); g.add(new THREE.Mesh(buah, std('#e0302f', 0.24)), new THREE.Mesh(kelopak, std('#3d8b4a', 0.6)), new THREE.Mesh(tangkai, std('#5b7d3a', 0.7)));
  padatkan(g); return g;
}
