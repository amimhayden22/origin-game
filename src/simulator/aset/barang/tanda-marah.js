// ASET (V4): tanda marah ala komik yang muncul di atas kendaraan sehabis kesenggol.
// Mengembalikan satu Sprite. Mesin game mengatur letak dan ukurannya; gambarnya dibuat sekali lalu dipakai bersama.
import * as THREE from 'three';

export default function tandaMarah(alat) {
  const { sekali, bidang } = alat;
  const bahan = sekali('bahanTandaMarah', () => new THREE.SpriteMaterial({
    transparent: true, depthWrite: false, toneMapped: false, fog: false,
    map: bidang(128, 128, (x, w, h) => { // empat lengkung yang saling membelakangi, bertepi putih
      x.translate(w / 2, h / 2); x.rotate(0.18); x.lineCap = x.lineJoin = 'round';
      for (const [warna, tebal] of [['#ffffff', 27], ['#e0263c', 15]]) for (let i = 0; i < 4; i++) { x.save(); x.rotate((i * Math.PI) / 2); x.strokeStyle = warna; x.lineWidth = tebal; x.beginPath(); x.moveTo(13, -45); x.quadraticCurveTo(14, -14, 45, -13); x.stroke(); x.restore(); }
    }),
  }));
  const s = new THREE.Sprite(bahan); s.scale.setScalar(0.9); return s;
}
