<script>
  import Bagikan from './Bagikan.svelte';
  import { onMount } from 'svelte';
  import Ikon from './Ikon.svelte';
  import { buatMenara } from './lib/menara.js';

  let { kembali } = $props();
  let kanvas, gim;
  let hud = $state({ lantai: 0, skor: 0, nyawa: 3 });
  let fase = $state('Kota'), main = $state(false), hasil = $state(null), suara = $state(true), pesan = $state('');

  onMount(() => {
    gim = buatMenara(kanvas, {
      hud: (v) => (hud = v),
      fase: (v) => (fase = v),
      pesan: (v) => (pesan = v),
      selesai: (v) => { hasil = v; main = false; },
    });
    return () => gim.hancur();
  });

  function mulai() { main = true; gim.mulai(); }
  function gantiSuara() { suara = !suara; gim.suara(suara); }
</script>

<div class="gim gim--menara">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>Menara Koperasi</h1>
  </div>

  <div class="hud">
    <div><span>Lantai</span><b>{hud.lantai}</b></div>
    <div><span>Poin</span><b>{hud.skor}</b></div>
    <div><span>Nyawa</span><b aria-label="{hud.nyawa} nyawa">{'♥'.repeat(hud.nyawa) || '–'}</b></div>
  </div>

  <div class="arena">
    <canvas bind:this={kanvas} aria-label="Area game. Ketuk atau tekan spasi untuk menurunkan gedung."></canvas>
    <span class="badge fase">{fase}</span>
    <p class="visually-hidden" role="status">{main && pesan ? `${pesan} Lantai ${hud.lantai}, nyawa ${hud.nyawa}` : ''}</p>
    {#if main}<button class="btn btn--primary turunkan" type="button" onclick={() => gim.lepas()}>Turunkan</button>{/if}
    {#if !main}
      <div class="layar">
        <div class="card">
          <h2 class="card__title">{hasil ? (hasil.baru ? 'Rekor baru!' : 'Selesai') : 'Siap membangun?'}</h2>
          <p class="card__text">
            {#if hasil}{hasil.lantai} lantai, {hasil.skor} poin. Rekor: {hasil.rekor}
            {:else}Ketuk layar untuk menurunkan gedung koperasi. Tumpuk pas di tengah supaya dapat bonus.{/if}
          </p>
          <button class="btn btn--primary btn--block btn--play" type="button" onclick={mulai} aria-label={hasil ? 'Main lagi' : 'Mulai'}>{#if hasil}Main lagi{:else}<Ikon nama="play" />{/if}</button>
          {#if hasil}<Bagikan kelas="btn--secondary btn--block" label="Pamerin skor" teks={`Menaraku di Menara Koperasi tembus ${hasil.lantai} lantai, ${hasil.skor} poin. Berani nyaingin?`} />{/if}
        </div>
      </div>
    {/if}
  </div>

  <div class="alat">
    <button class="btn btn--outline-secondary btn--sm" type="button" aria-pressed={suara} onclick={gantiSuara}><Ikon nama={suara ? 'volume-2' : 'volume-x'} />Suara: {suara ? 'nyala' : 'mati'}</button>
  </div>
</div>
