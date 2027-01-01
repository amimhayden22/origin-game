// ASET (V4): sandal jepit yang dilempar asasin, solnya berbentuk telapak kaki dan talinya melengkung. Panjang sekitar 0,58 m, ujungnya menghadap -z.
// Dipakai juga di peci pejabat kalau kena.
// Titik nol di tengah. Mesin game yang menggerakkan dan memutarnya. Ukurannya sengaja dibesarkan supaya kelihatan saat melayang.
import * as THREE from 'three';

export default function sandal(alat) {
  const { PI, padatkan, sekali, std, mergeGeometries } = alat;
  const { bawah, garis, atas, tali } = sekali('sandalV4', () => {
    // garis telapak: lebar di jari, ramping di lengkung kaki, bulat di tumit
    const telapak = new THREE.Shape(new THREE.SplineCurve([[0, 0.29], [0.075, 0.268], [0.122, 0.19], [0.122, 0.09], [0.093, -0.04], [0.088, -0.16], [0.062, -0.258], [0, -0.288], [-0.062, -0.258], [-0.084, -0.16], [-0.082, -0.04], [-0.108, 0.09], [-0.112, 0.19], [-0.072, 0.268], [0, 0.29]].map((q) => new THREE.Vector2(...q))).getPoints(34));
    const lapis = (tebal, y, susut, bulat = 0.006) => {
      const g = new THREE.ExtrudeGeometry(telapak, { depth: tebal - bulat * 2, bevelEnabled: true, bevelSize: bulat, bevelThickness: bulat, bevelSegments: 1, bevelOffset: -susut - bulat }).rotateX(-PI / 2).translate(0, y + bulat, 0), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.max(0, -p.getZ(i) - 0.12) ** 2 * 1.1); // ujung depan sedikit terangkat
      g.computeVertexNormals(); return g;
    };
    // tali pipih dari jepitan ke dua sisi telapak
    const pita = (a) => {
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.055, -0.165], [a * 0.03, 0.115, -0.105], [a * 0.075, 0.115, -0.01], [a * 0.1, 0.045, 0.085]].map((q) => new THREE.Vector3(...q))), 9, 0.02, 6, false), p = g.attributes.position, pusat = new THREE.Vector3();
      for (let i = 0; i <= 9; i++) { g.parameters.path.getPointAt(i / 9, pusat); const lebar = 0.8 + 0.5 * Math.sin((i / 9) * PI); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; p.setXYZ(k, pusat.x + (p.getX(k) - pusat.x) * lebar, pusat.y + (p.getY(k) - pusat.y) * 0.55, pusat.z + (p.getZ(k) - pusat.z) * lebar); } }
      g.computeVertexNormals(); return g;
    };
    return { bawah: lapis(0.034, -0.062, 0), garis: lapis(0.016, -0.03, 0.001, 0.003), atas: lapis(0.03, -0.016, 0.003), tali: mergeGeometries([pita(-1), pita(1), new THREE.CylinderGeometry(0.014, 0.017, 0.07, 7).toNonIndexed().translate(0, 0.035, -0.166)].map((g) => (g.index ? g.toNonIndexed() : g))) };
  });
  const g = new THREE.Group(); for (const [geo, warna, kasar] of [[bawah, '#f4f6fb', 0.6], [garis, '#1f4ec2', 0.55], [atas, '#3da5ff', 0.65], [tali, '#1f4ec2', 0.4]]) g.add(new THREE.Mesh(geo, std(warna, kasar)));
  padatkan(g); return g;
}
