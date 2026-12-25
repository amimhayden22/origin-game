<script>
  import { cegahTahan } from './lib/sentuh.js';
  import { onMount } from 'svelte';
  import Bagikan from './Bagikan.svelte';
  import Ikon from './Ikon.svelte';
  import { buatUlar } from './lib/ular.js';

  let { kembali } = $props();
  let kanvas;
  let game = $state();
  let info = $state({ layar: 'MENU', skor: 0, rekor: 0, baru: false });
  let suara = $state(true);
  let mode = $state('TEMBUS');
  let kecepatan = $state(5);

  onMount(() => {
    const g = buatUlar(kanvas, { layar: (x) => (info = x) });
    info = { ...info, rekor: g.state.highScore };
    game = g;
    return () => g.hancur();
  });
  $effect(() => { game?.atur({ mode, kecepatan }); });

  const peta = { ArrowUp: [0, -1], w: [0, -1], 2: [0, -1], ArrowDown: [0, 1], s: [0, 1], 8: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], 4: [-1, 0], ArrowRight: [1, 0], d: [1, 0], 6: [1, 0] };
  function kunci(e) {
    if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const l = game.state.screen;
    if (peta[k]) { if (l === 'PLAYING') { e.preventDefault(); game.arah(...peta[k]); } return; }
    if (k === 'Escape') return game.jeda();
    if (e.target.closest?.('button,a,summary,input')) return;
    if (k === ' ' || k === 'Enter') {
      e.preventDefault();
      if (l === 'PLAYING' || l === 'PAUSED') game.jeda(); else game.mulai();
    }
  }
  // geser jari di layar
  let awal = null;
  function turun(e) { awal = [e.clientX, e.clientY]; }
  function naik(e) {
    if (!awal || !game) return;
    const dx = e.clientX - awal[0], dy = e.clientY - awal[1]; awal = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) game.arah(dx > 0 ? 1 : -1, 0); else game.arah(0, dy > 0 ? 1 : -1);
  }
  function gantiSuara() { suara = !suara; game.suara(suara); }
</script>

<svelte:window onkeydown={kunci} />

<div class="gim">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>Ular Jadul</h1>
  </div>

  <div class="layar-ular">
    <canvas bind:this={kanvas} width="232" height="156" aria-label="Area game Ular Jadul. Gerak pakai panah atau geser jari." onpointerdown={turun} onpointerup={naik}></canvas>
  </div>

  {#if info.layar === 'PLAYING'}
    <div class="dpad" role="group" aria-label="Arah" oncontextmenu={(e) => e.preventDefault()}>
      <button class="btn btn--secondary dpad__atas" type="button" use:cegahTahan onpointerdown={() => game.arah(0, -1)} aria-label="Atas"><Ikon nama="arrow-up" /></button>
      <button class="btn btn--secondary dpad__kiri" type="button" use:cegahTahan onpointerdown={() => game.arah(-1, 0)} aria-label="Kiri"><Ikon nama="arrow-left" /></button>
      <button class="btn btn--secondary dpad__bawah" type="button" use:cegahTahan onpointerdown={() => game.arah(0, 1)} aria-label="Bawah"><Ikon nama="arrow-down" /></button>
      <button class="btn btn--secondary dpad__kanan" type="button" use:cegahTahan onpointerdown={() => game.arah(1, 0)} aria-label="Kanan"><Ikon nama="arrow-right" /></button>
    </div>
    <div class="alat"><button class="btn btn--outline-secondary btn--sm" type="button" onclick={() => game.jeda()}>Jeda (Spasi)</button></div>
    <p class="text-center text-muted">Keyboard: panah, WASD, atau tombol 2 4 6 8. Bisa juga geser jari di layar.</p>
  {:else}
    <div class="card panel-bola">
      {#if info.layar === 'MENU'}
        <h2 class="card__title">Makan, jangan nabrak!</h2>
        <p class="card__text">Rekor: {info.rekor}</p>
        <div class="segmented" role="group" aria-label="Mode">
          <button type="button" aria-pressed={mode === 'TEMBUS'} onclick={() => (mode = 'TEMBUS')}>Tembus tembok</button>
          <button type="button" aria-pressed={mode === 'TEMBOK'} onclick={() => (mode = 'TEMBOK')}>Ada tembok</button>
        </div>
        <label class="kecepatan">Kecepatan: {kecepatan}<input type="range" min="1" max="9" bind:value={kecepatan} /></label>
        <button class="btn btn--primary btn--block btn--play" type="button" onclick={() => game.mulai()} aria-label="Mulai main" title="Mulai (Enter)"><Ikon nama="play" /></button>
      {:else if info.layar === 'PAUSED'}
        <h2 class="card__title">Jeda dulu</h2>
        <button class="btn btn--primary btn--block" type="button" onclick={() => game.jeda()}>Lanjut (Spasi)</button>
        <button class="btn btn--ghost btn--block" type="button" onclick={() => game.menu()}>Ke menu</button>
      {:else}
        <h2 class="card__title">{info.baru ? 'Rekor baru!' : 'Yah, nabrak!'}</h2>
        <p class="card__text">Skor: {info.skor}. Rekor: {info.rekor}</p>
        <button class="btn btn--primary btn--block" type="button" onclick={() => game.mulai()}>Main lagi (Enter)</button>
        <Bagikan kelas="btn--secondary btn--block" label="Pamerin skor" teks={`Aku dapet ${info.skor} poin di Ular Jadul. Bisa ngalahin ga?`} />
        <button class="btn btn--ghost btn--block" type="button" onclick={() => game.menu()}>Ke menu</button>
      {/if}
    </div>
  {/if}

  <div class="alat">
    <button class="btn btn--outline-secondary btn--sm" type="button" aria-pressed={suara} onclick={gantiSuara}><Ikon nama={suara ? 'volume-2' : 'volume-x'} />Suara: {suara ? 'nyala' : 'mati'}</button>
  </div>
</div>
