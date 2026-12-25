<script>
  import { onMount } from 'svelte';
  import Bagikan from './Bagikan.svelte';
  import Ikon from './Ikon.svelte';
  import { UKURAN, buatSoal, bentrok } from './lib/sudoku.js';

  let { kembali } = $props();
  const NAMA = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };
  let n = $state(6), level = $state('mudah');
  let layar = $state('MENU'); // MENU | MAIN | MENANG
  let soal = $state([]), jawab = [], isi = $state([]);
  let pilih = $state(-1), detik = $state(0), petunjuk = $state(0), rekor = $state(0), baru = $state(false);
  let timer;

  const kunciRekor = () => `rekorSudoku-${n}-${level}`;
  function bacaRekor() { try { return +localStorage.getItem(kunciRekor()) || 0; } catch { return 0; } }
  $effect(() => { n; level; rekor = bacaRekor(); });

  const waktu = (d) => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
  const sedikit = $derived(isi.length ? bentrok(isi, n) : new Set());
  const angkaPilih = $derived(pilih >= 0 ? isi[pilih] : 0);
  const sisaPetunjuk = $derived(3 - petunjuk);
  // jumlah tiap angka yang sudah terpakai, buat ngasih tahu angka mana yang udah habis
  const dipakai = $derived.by(() => { const m = {}; for (const v of isi) if (v) m[v] = (m[v] || 0) + 1; return m; });

  function mulai() {
    const s = buatSoal(n, level);
    soal = s.soal; jawab = s.jawab; isi = s.soal.slice(); pilih = -1; detik = 0; petunjuk = 0; baru = false; layar = 'MAIN';
    clearInterval(timer); timer = setInterval(() => detik++, 1000);
  }
  onMount(() => () => clearInterval(timer));

  function cekMenang() {
    if (isi.includes(0) || bentrok(isi, n).size) return;
    clearInterval(timer);
    const r = bacaRekor();
    if (!r || detik < r) { try { localStorage.setItem(kunciRekor(), String(detik)); } catch {} baru = true; rekor = detik; }
    layar = 'MENANG';
  }
  function taruh(v) {
    if (pilih < 0 || soal[pilih]) return;
    isi[pilih] = isi[pilih] === v ? 0 : v; cekMenang();
  }
  function hapus() { if (pilih >= 0 && !soal[pilih]) isi[pilih] = 0; }
  function bantu() {
    if (sisaPetunjuk <= 0) return;
    let i = pilih >= 0 && !soal[pilih] && isi[pilih] !== jawab[pilih] ? pilih : isi.findIndex((v, k) => v !== jawab[k]);
    if (i < 0) return;
    pilih = i; isi[i] = jawab[i]; petunjuk++; cekMenang();
  }
  function kunci(e) {
    if (layar !== 'MAIN' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return;
    const k = e.key;
    if (/^[1-9]$/.test(k) && +k <= n) { e.preventDefault(); taruh(+k); }
    else if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); hapus(); }
    else if (k.startsWith('Arrow')) {
      e.preventDefault(); let p = pilih < 0 ? 0 : pilih, r = (p / n) | 0, c = p % n;
      if (k === 'ArrowUp') r = (r + n - 1) % n; if (k === 'ArrowDown') r = (r + 1) % n;
      if (k === 'ArrowLeft') c = (c + n - 1) % n; if (k === 'ArrowRight') c = (c + 1) % n;
      pilih = r * n + c;
    } else if (k === 'h' || k === 'H') bantu();
  }
  function kelasSel(i) {
    const { br, bc } = UKURAN[n], r = (i / n) | 0, c = i % n;
    const p = pilih, pr = (p / n) | 0, pc = p % n;
    return {
      'sel--kunci': !!soal[i], 'sel--salah': sedikit.has(i), 'sel--pilih': i === p,
      'sel--sejalur': p >= 0 && i !== p && (r === pr || c === pc || (((r / br) | 0) === ((pr / br) | 0) && ((c / bc) | 0) === ((pc / bc) | 0))),
      'sel--sama': p >= 0 && i !== p && !!isi[i] && isi[i] === angkaPilih,
      'sel--kanan': (c + 1) % bc === 0 && c < n - 1, 'sel--bawah': (r + 1) % br === 0 && r < n - 1,
    };
  }
</script>

<svelte:window onkeydown={kunci} />

<div class="gim">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>Sudoku Mini</h1>
  </div>

  {#if layar === 'MAIN' || layar === 'MENANG'}
    <div class="hud">
      <div><span>Waktu</span><b>{waktu(detik)}</b></div>
      <div><span>Ukuran</span><b>{n}x{n}</b></div>
      <div><span>Level</span><b class="hud__kecil">{NAMA[level]}</b></div>
    </div>
    <div class="sdk" style="--n: {n}" role="grid" aria-label="Papan sudoku {n} kali {n}">
      {#each isi as v, i (i)}
        <button type="button" class="sel {Object.entries(kelasSel(i)).filter(([, b]) => b).map(([k]) => k).join(' ')}" role="gridcell"
          aria-label="Baris {((i / n) | 0) + 1}, kolom {(i % n) + 1}, {v ? 'angka ' + v : 'kosong'}{soal[i] ? ', soal' : ''}"
          onclick={() => (pilih = i)} disabled={layar === 'MENANG'}>{v || ''}</button>
      {/each}
    </div>
  {/if}

  {#if layar === 'MAIN'}
    <div class="pad" style="--n: {n}" role="group" aria-label="Pilih angka">
      {#each Array.from({ length: n }, (_, k) => k + 1) as v}
        <button class="btn btn--secondary" type="button" disabled={dipakai[v] >= n} onclick={() => taruh(v)} aria-label="Isi angka {v}">{v}</button>
      {/each}
    </div>
    <div class="alat">
      <button class="btn btn--outline-secondary btn--sm" type="button" onclick={hapus}>Hapus</button>
      <button class="btn btn--outline-secondary btn--sm" type="button" onclick={bantu} disabled={sisaPetunjuk <= 0}><Ikon nama="hash" />Bantu ({sisaPetunjuk})</button>
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => { clearInterval(timer); layar = 'MENU'; }}>Ke menu</button>
    </div>
    <p class="text-center text-muted">Keyboard: panah buat pindah, angka buat ngisi, Backspace buat hapus, H buat bantuan.</p>
  {:else if layar === 'MENU'}
    <div class="card panel-bola">
      <h2 class="card__title">Isi sampai penuh!</h2>
      <p class="card__text">Tiap baris, kolom, dan kotak harus berisi angka 1 sampai {n} tanpa kembar. {rekor ? `Waktu terbaik: ${waktu(rekor)}` : 'Belum ada rekor.'}</p>
      <div class="segmented" role="group" aria-label="Ukuran">
        <button type="button" aria-pressed={n === 4} onclick={() => (n = 4)}>4x4</button>
        <button type="button" aria-pressed={n === 6} onclick={() => (n = 6)}>6x6</button>
      </div>
      <div class="segmented" role="group" aria-label="Level">
        {#each Object.keys(NAMA) as l}<button type="button" aria-pressed={level === l} onclick={() => (level = l)}>{NAMA[l]}</button>{/each}
      </div>
      <button class="btn btn--primary btn--block btn--play" type="button" onclick={mulai} aria-label="Mulai main" title="Mulai"><Ikon nama="play" /></button>
    </div>
  {:else}
    <div class="card panel-bola">
      <h2 class="card__title">Beres! 🎉</h2>
      <p class="card__text">Kelar dalam {waktu(detik)}{petunjuk ? `, pakai ${petunjuk} bantuan` : ''}. {baru ? 'Rekor baru!' : `Terbaik: ${waktu(rekor)}`}</p>
      <button class="btn btn--primary btn--block" type="button" onclick={mulai}>Main lagi</button>
      <Bagikan kelas="btn--secondary btn--block" label="Pamerin waktu" teks={`Aku nyelesein Sudoku Mini ${n}x${n} level ${NAMA[level].toLowerCase()} dalam ${waktu(detik)}. Bisa lebih cepat?`} />
      <button class="btn btn--ghost btn--block" type="button" onclick={() => (layar = 'MENU')}>Ke menu</button>
    </div>
  {/if}
</div>
