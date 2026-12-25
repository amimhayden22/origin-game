<script>
  import Bagikan from './Bagikan.svelte';
  import { onMount } from 'svelte';
  import Ikon from './Ikon.svelte';
  import { lukis } from './lib/lukis.js';

  let { kembali } = $props();
  const N = 3, KOSONG = 8;
  let posisi = $state([...Array(N * N).keys()]); // posisi[sel] = nomor keping
  let langkah = $state(0), detik = $state(0), rekor = $state(0);
  let selesai = $state(false), tampilMenang = $state(false);
  let nomor = $state(false), suara = $state(true), gambar = $state('');
  let berkas, nomorGambar = 0, timer = null, tunda, audio;
  let nada = [];

  const tetangga = (s) => [s - N, s + N, s % N ? s - 1 : -1, s % N < N - 1 ? s + 1 : -1].filter((t) => t >= 0 && t < N * N);
  function bacaRekor() { try { return +localStorage.getItem('rekorPuzzle') || 0; } catch { return 0; } }

  // acak dengan langkah sah, jadi pasti bisa diselesaikan
  function mulai() {
    clearInterval(timer); clearTimeout(tunda); timer = null;
    langkah = detik = 0; selesai = tampilMenang = false;
    const p = [...Array(N * N).keys()];
    let k = 8, lalu = -1;
    do {
      for (let i = 0; i < 150; i++) {
        const c = tetangga(k).filter((t) => t !== lalu), t = c[(Math.random() * c.length) | 0];
        [p[k], p[t]] = [p[t], p[k]]; lalu = k; k = t;
      }
    } while (p.every((v, i) => v === i));
    posisi = p; rekor = bacaRekor();
  }

  // ketuk keping sebaris/sekolom dengan kotak kosong untuk menggeser
  function ketuk(id) {
    if (selesai) return;
    const s = posisi.indexOf(id);
    let e = posisi.indexOf(KOSONG), arah;
    if (Math.floor(s / N) === Math.floor(e / N)) arah = Math.sign(s - e);
    else if (s % N === e % N) arah = Math.sign(s - e) * N;
    if (!arah) return;
    if (!timer) timer = setInterval(() => detik++, 1000);
    while (e !== s) { [posisi[e], posisi[e + arah]] = [posisi[e + arah], posisi[e]]; e += arah; langkah++; }
    bunyi(420, 0.05);
    if (posisi.every((v, i) => v === i)) menang();
  }

  function menang() {
    selesai = true; clearInterval(timer);
    const r = bacaRekor();
    if (!r || langkah < r) { rekor = langkah; try { localStorage.setItem('rekorPuzzle', langkah); } catch {} }
    nada = [523, 659, 784, 1047].map((f, i) => setTimeout(() => bunyi(f, 0.15), i * 130));
    tunda = setTimeout(() => (tampilMenang = true), 700);
  }

  function bunyi(f, lama) {
    if (!suara) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
      const o = audio.createOscillator(), v = audio.createGain();
      o.type = 'square'; o.frequency.value = f; v.gain.value = 0.05;
      o.connect(v); v.connect(audio.destination); o.start(); o.stop(audio.currentTime + lama);
    } catch {}
  }

  // gambar contoh kecil ikut berganti
  function pakai(c) { gambar = c.toDataURL('image/jpeg', 0.9); mulai(); }
  function ganti() { nomorGambar = (nomorGambar + 1) % 3; pakai(lukis(nomorGambar)); }
  function foto(e) {
    const f = e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => { // potong tengah jadi persegi
      const c = document.createElement('canvas'); c.width = c.height = 600;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 600, 600);
      URL.revokeObjectURL(url); pakai(c);
    };
    img.src = url; e.target.value = '';
  }

  onMount(() => {
    pakai(lukis(0));
    return () => { clearInterval(timer); clearTimeout(tunda); nada.forEach(clearTimeout); audio?.close(); };
  });
</script>

<div class="gim">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>Puzzle Geser Jadul</h1>
  </div>

  <div class="hud">
    <div><span>Langkah</span><b>{langkah}</b></div>
    <div><span>Contoh</span>{#if gambar}<img class="contoh" src={gambar} alt="Gambar yang harus disusun" width="56" height="56" />{/if}</div>
    <div><span>Detik</span><b>{detik}</b></div>
  </div>

  <div class="papan">
    {#each { length: N * N } as _, id (id)}
      {@const s = posisi.indexOf(id)}
      <button
        class="keping" type="button" onclick={() => ketuk(id)}
        aria-label="Keping {id + 1}, baris {Math.floor(s / N) + 1} kolom {(s % N) + 1}"
        disabled={id === KOSONG && !selesai}
        style="left:{((s % N) * 100) / N}%;top:{(Math.floor(s / N) * 100) / N}%;opacity:{id === KOSONG && !selesai ? 0 : 1};background-image:url({gambar});background-position:{(id % N) * 50}% {Math.floor(id / N) * 50}%"
      >{#if nomor}<span class="badge">{id + 1}</span>{/if}</button>
    {/each}
    {#if tampilMenang}
      <div class="tutup" role="status">
        <h2>Kamu menang!</h2>
        <p>{langkah} langkah, {detik} detik</p>
        <button class="btn btn--primary" type="button" onclick={mulai}>Main lagi</button>
        <Bagikan label="Pamerin skor" teks={`Aku beresin Puzzle Geser Jadul dalam ${langkah} langkah, ${detik} detik. Bisa lebih cepet ga?`} />
      </div>
    {/if}
  </div>

  <p class="text-center">{rekor ? `Rekor: ${rekor} langkah` : 'Susun kayak gambar contoh, yuk!'}</p>

  <div class="alat">
    <button class="btn btn--primary btn--sm" type="button" onclick={mulai}><Ikon nama="shuffle" />Acak</button>
    <button class="btn btn--outline-secondary btn--sm" type="button" onclick={ganti}><Ikon nama="image" />Gambar</button>
    <button class="btn btn--outline-secondary btn--sm" type="button" onclick={() => berkas.click()}><Ikon nama="camera" />Fotoku</button>
    <button class="btn btn--outline-secondary btn--sm" type="button" aria-pressed={nomor} onclick={() => (nomor = !nomor)}><Ikon nama="hash" />Nomor</button>
    <button class="btn btn--outline-secondary btn--sm" type="button" aria-pressed={suara} onclick={() => (suara = !suara)}><Ikon nama={suara ? 'volume-2' : 'volume-x'} />Suara</button>
  </div>
  <input type="file" accept="image/*" hidden bind:this={berkas} onchange={foto} />
</div>
