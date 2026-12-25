<script>
  import { cegahTahan } from './lib/sentuh.js';
  import { onMount } from 'svelte';
  import Bagikan from './Bagikan.svelte';
  import Ikon from './Ikon.svelte';
  import { buatKriket } from './lib/kriket.js';

  let { kembali } = $props();
  let kanvas, game;
  let info = $state({ layar: 'MENU', skor: 0, rekor: 0, out: 0, bola: 0 });
  let suara = $state(true);

  onMount(() => {
    game = buatKriket(kanvas, { layar: (x) => (info = x) });
    info = { ...info, rekor: game.state.rekor };
    return () => game.hancur();
  });

  const arahKunci = { ArrowLeft: 'left', a: 'left', 4: 'left', ArrowRight: 'right', d: 'right', 6: 'right' };
  function kunci(e, tekan) {
    if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const l = game.state.screen, arah = arahKunci[k];
    if (arah) { if (l === 'PLAYING') { e.preventDefault(); game.input[arah] = tekan; } else if (!tekan) game.input[arah] = false; return; }
    if (!tekan) return;
    if (k === 'Escape') return game.jeda();
    if (l === 'PLAYING' && (k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'w' || k === '5')) { e.preventDefault(); return game.pukul(); }
    if (e.target.closest?.('button,a,summary,input')) return;
    if (k === ' ' || k === 'Enter') { e.preventDefault(); if (l === 'PAUSED') game.jeda(); else if (l !== 'PLAYING') game.mulai(); }
  }
  function tahan(node, arah) {
    const atur = (v) => (e) => { e.preventDefault(); if (game) game.input[arah] = v; };
    const turun = atur(true), naik = atur(false);
    cegahTahan(node); node.addEventListener('pointerdown', turun);
    for (const n of ['pointerup', 'pointerleave', 'pointercancel']) node.addEventListener(n, naik);
  }
  function ayun(node) {
    cegahTahan(node); node.addEventListener('pointerdown', (e) => { e.preventDefault(); game?.pukul(); });
  }
  function gantiSuara() { suara = !suara; game.suara(suara); }
</script>

<svelte:window onkeydown={(e) => kunci(e, true)} onkeyup={(e) => kunci(e, false)} />

<div class="gim">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>Kriket</h1>
  </div>

  <div class="layar-kanvas layar-kanvas--tegak">
    <canvas bind:this={kanvas} width="240" height="320" aria-label="Area game Kriket" style="aspect-ratio: 240 / 320"></canvas>
  </div>

  {#if info.layar === 'PLAYING'}
    <div class="kendali" role="group" aria-label="Kontrol" oncontextmenu={(e) => e.preventDefault()}>
      <button class="btn btn--secondary" type="button" use:tahan={'left'} aria-label="Geser kiri"><Ikon nama="arrow-left" /></button>
      <button class="btn btn--secondary" type="button" use:tahan={'right'} aria-label="Geser kanan"><Ikon nama="arrow-right" /></button>
      <button class="btn btn--primary" type="button" use:ayun aria-label="Pukul">Pukul!</button>
    </div>
    <div class="alat"><button class="btn btn--outline-secondary btn--sm" type="button" onclick={() => game.jeda()}>Jeda (Esc)</button></div>
    <p class="text-center text-muted">Geser pemukul ke arah bola, pukul pas bola udah dekat. Keyboard: panah kiri dan kanan, Spasi buat mukul.</p>
  {:else}
    <div class="card panel-bola">
      {#if info.layar === 'MENU'}
        <h2 class="card__title">Siap mukul?</h2>
        <p class="card__text">Ada 18 bola dan 3 nyawa. Tebak ke mana bola bakal lewat, geser pemukulnya, lalu ayun. Makin pas waktunya, makin banyak run. Rekor: {info.rekor}</p>
        <button class="btn btn--primary btn--block btn--play" type="button" onclick={() => game.mulai()} aria-label="Mulai main" title="Mulai (Enter)"><Ikon nama="play" /></button>
      {:else if info.layar === 'PAUSED'}
        <h2 class="card__title">Jeda dulu</h2>
        <button class="btn btn--primary btn--block" type="button" onclick={() => game.jeda()}>Lanjut (Esc)</button>
        <button class="btn btn--ghost btn--block" type="button" onclick={() => game.menu()}>Ke menu</button>
      {:else}
        <h2 class="card__title">{info.out >= 3 ? 'Out semua!' : 'Babak selesai!'}</h2>
        <p class="card__text">Kamu dapet {info.skor} run. Rekor: {info.rekor}</p>
        <button class="btn btn--primary btn--block" type="button" onclick={() => game.mulai()}>Main lagi (Enter)</button>
        <Bagikan kelas="btn--secondary btn--block" label="Pamerin skor" teks={`Aku dapet ${info.skor} run di Kriket. Bisa ngalahin ga?`} />
        <button class="btn btn--ghost btn--block" type="button" onclick={() => game.menu()}>Ke menu</button>
      {/if}
    </div>
  {/if}

  <div class="alat">
    <button class="btn btn--outline-secondary btn--sm" type="button" aria-pressed={suara} onclick={gantiSuara}><Ikon nama={suara ? 'volume-2' : 'volume-x'} />Suara: {suara ? 'nyala' : 'mati'}</button>
  </div>
</div>
