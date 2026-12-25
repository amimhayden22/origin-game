<script>
  import Menu from './Menu.svelte';
  import Puzzle from './Puzzle.svelte';
  import Menara from './Menara.svelte';
  import Ikon from './Ikon.svelte';
  import Bola from './Bola.svelte';
  import Ular from './Ular.svelte';
  import Gulir from './Gulir.svelte';
  import Angkasa from './Angkasa.svelte';
  import Kriket from './Kriket.svelte';
  import Totot from './Totot.svelte';
  import Sudoku from './Sudoku.svelte';
  import Info from './Info.svelte';
  import Analitik from './Analitik.svelte';
  import Kaki from './Kaki.svelte';
  import Akses from './Akses.svelte';
  import { bukaAkses } from './lib/akses.svelte.js';
  import { bacaHalaman, pasangJudul, pindahAlamat } from './lib/navigasi.js';
  import { catatHalaman } from './lib/hitung.js';

  let halaman = $state(bacaHalaman());

  const GIM = ['puzzle', 'menara', 'bola', 'ular', 'gulir', 'angkasa', 'totot', 'kriket', 'sudoku'];
  let penuh = $state(false), bungkus = $state(null);
  async function keluarPenuh() {
    penuh = false;
    if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} }
  }
  async function togglePenuh() {
    if (penuh) return keluarPenuh();
    penuh = true;
    try { await bungkus?.requestFullscreen?.({ navigationUI: 'hide' }); } catch {}
  }
  // ukuran kanvas di mode layar penuh: sebesar mungkin tanpa menutupi tombol kontrol
  function ukur() {
    const k = bungkus?.querySelector('.layar-kanvas'), c = k?.querySelector('canvas');
    if (!k || !c) return;
    if (!penuh) { k.style.width = ''; k.style.maxWidth = ''; return; }
    const w = Math.min(innerWidth - 32, Math.floor(innerHeight * 0.52 * (c.width / c.height)));
    k.style.maxWidth = 'none'; k.style.width = Math.max(200, w) + 'px';
  }
  $effect(() => { penuh; halaman; bungkus; queueMicrotask(ukur); });
  function tombolF(e) {
    if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey || !GIM.includes(halaman) || e.target.closest?.('input,textarea,[contenteditable]')) return;
    e.preventDefault(); togglePenuh();
  }

  function buka(nama) {
    if (penuh) keluarPenuh();
    halaman = nama;
    pindahAlamat(nama);
    scrollTo(0, 0);
  }
  // tombol kembali dan maju di browser, atau tautan # lama
  function ikutAlamat() { if (penuh) keluarPenuh(); halaman = bacaHalaman(); scrollTo(0, 0); }
  $effect(() => { pasangJudul(halaman); if (halaman !== 'analitik') catatHalaman(halaman, GIM.includes(halaman)); });
</script>

<svelte:window onhashchange={ikutAlamat} onpopstate={ikutAlamat} onkeydown={tombolF} onresize={ukur} />
<svelte:document onfullscreenchange={() => { if (!document.fullscreenElement && penuh) penuh = false; }} />

<a class="skip-link" href="#isi" onclick={(e) => { e.preventDefault(); document.getElementById('isi').focus(); }}>Langsung ke isi</a>
<header class="site-header site-header--static">
  <div class="container site-header__inner">
    <button class="btn btn--ghost btn--sm" type="button" onclick={() => buka('menu')} aria-label="Ke menu game">
      <svg class="brand__logo" role="img" aria-label="Origin"><use href="#origin-logo" /></svg>
    </button>
    <div class="site-header__actions">
      <button class="btn btn--outline-secondary btn--sm tombol-akses" type="button" onclick={bukaAkses} aria-label="Aksesibilitas"><Ikon nama="accessibility" /><span>Aksesibilitas</span></button>
      <div class="segmented segmented--icons" role="group" aria-label="Tema">
        <button type="button" data-theme-choice="light" aria-label="Terang" aria-pressed="false"><Ikon nama="sun" /></button>
        <button type="button" data-theme-choice="system" aria-label="Ikuti sistem" aria-pressed="true"><Ikon nama="monitor" /></button>
        <button type="button" data-theme-choice="dark" aria-label="Gelap" aria-pressed="false"><Ikon nama="moon" /></button>
      </div>
    </div>
  </div>
</header>

<main class="container" id="isi" tabindex="-1" class:utama--menu={halaman === 'menu'}>
  <div class="bungkus" class:bungkus--penuh={penuh} bind:this={bungkus}>
  {#if GIM.includes(halaman)}
    <button class="btn btn--ghost btn--icon btn--sm bungkus__penuh" type="button" onclick={togglePenuh} aria-pressed={penuh} aria-label={penuh ? 'Keluar dari layar penuh' : 'Layar penuh'} title={penuh ? 'Keluar layar penuh (F)' : 'Layar penuh (F)'}><Ikon nama={penuh ? 'minimize' : 'maximize'} /></button>
  {/if}
  {#if halaman === 'puzzle'}
    <Puzzle kembali={() => buka('menu')} />
  {:else if halaman === 'menara'}
    <Menara kembali={() => buka('menu')} />
  {:else if halaman === 'bola'}
    <Bola kembali={() => buka('menu')} />
  {:else if halaman === 'ular'}
    <Ular kembali={() => buka('menu')} />
  {:else if halaman === 'gulir'}
    <Gulir kembali={() => buka('menu')} />
  {:else if halaman === 'angkasa'}
    <Angkasa kembali={() => buka('menu')} />
  {:else if halaman === 'totot'}
    <Totot kembali={() => buka('menu')} penuhkan={() => { if (!penuh && matchMedia('(pointer: coarse)').matches) togglePenuh(); }} />
  {:else if halaman === 'kriket'}
    <Kriket kembali={() => buka('menu')} />
  {:else if halaman === 'sudoku'}
    <Sudoku kembali={() => buka('menu')} />
  {:else if ['cara', 'privasi', 'syarat'].includes(halaman)}
    <Info {halaman} kembali={() => buka('menu')} />
  {:else if halaman === 'analitik'}
    <Analitik kembali={() => buka('menu')} />
  {:else}
    <Menu {buka} />
  {/if}
  </div>
</main>

<Kaki {buka} />
<Akses />
