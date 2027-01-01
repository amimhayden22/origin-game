// ASET (V3 · threejs-skills r188): lampu jalan dengan lengan gooseneck melengkung mulus TubeGeometry, umpak LatheGeometry, & logam anisotropy PBR.
// Wajib dikembalikan: { rangka, lampu, bahanRangka, bahanLampu }. Pangkal tiang di y = 0.
// Kepala lampunya harus tetap di x = -1,7 dan y = 6,35: pendar dan genangan cahayanya dipasang mesin game di situ.
import * as THREE from 'three';

export default function lampuJalan(alat) {
  const { gabungGeo, nyala, sekali } = alat;
  // umpak dasar berundak halus (LatheGeometry) tepat di y = 0 (diameter maks 0,32 m agar panjang Z <= 0,34 m)
  const profilUmpak = [[0.158, 0], [0.155, 0.36], [0.132, 0.44], [0.128, 0.56], [0.104, 0.64]].map(([x, y]) => new THREE.Vector2(x, y));
  // lengan gooseneck melengkung mulus dari puncak tiang menuju rumah lampu cobra-head (CatmullRomCurve3 + TubeGeometry)
  const kurvaLengan = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.75, 0),
    new THREE.Vector3(-0.08, 6.18, 0),
    new THREE.Vector3(-0.46, 6.44, 0),
    new THREE.Vector3(-1.05, 6.46, 0),
    new THREE.Vector3(-1.54, 6.42, 0),
  ]);
  // kap cobra-head aerodinamis ExtrudeGeometry
  const kapShape = new THREE.Shape();
  kapShape.moveTo(-0.42, 0); kapShape.lineTo(0.42, 0);
  kapShape.quadraticCurveTo(0.40, 0.09, 0.14, 0.115);
  kapShape.lineTo(-0.24, 0.10);
  kapShape.quadraticCurveTo(-0.44, 0.08, -0.42, 0);
  const kap = new THREE.ExtrudeGeometry(kapShape, { depth: 0.24, bevelEnabled: false });
  kap.translate(-1.70, 6.375, -0.12);

  const rangka = gabungGeo([
    new THREE.LatheGeometry(profilUmpak, 8),
    new THREE.CylinderGeometry(0.068, 0.102, 5.42, 8).translate(0, 3.35, 0),
    new THREE.CylinderGeometry(0.032, 0.070, 0.16, 8).translate(0, 6.14, 0),
    new THREE.TubeGeometry(kurvaLengan, 12, 0.044, 6, false),
    new THREE.BoxGeometry(0.72, 0.038, 0.048).rotateZ(-0.52).translate(-0.34, 5.78, 0), // penopang diagonal bawah
    kap,
  ]);

  const lampu = gabungGeo([
    new THREE.BoxGeometry(0.68, 0.048, 0.20).translate(-1.70, 6.35, 0),
  ]);

  // threejs-materials r188: logam aluminium tersikat (anisotropy + clearcoat halus)
  const bahanRangka = sekali('bahanLampuJalanV3', () => new THREE.MeshPhysicalMaterial({
    color: '#5b6787', roughness: 0.36, metalness: 0.78,
    anisotropy: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.3,
  }));

  return {
    rangka,
    lampu,
    bahanRangka,
    bahanLampu: nyala('#ffe2b0'),
  };
}
