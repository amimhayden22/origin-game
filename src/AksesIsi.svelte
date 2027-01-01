<script>
  import { akses } from './lib/akses.svelte.js';
  const pilihan = [
    ['santai', 'Tempo santai', 'Semua game jalan 30% lebih pelan.'],
    ['sekali', 'Sekali tekan', 'Tombol arah dan sirine ga perlu ditahan. Tekan sekali nyala, tekan lagi mati.'],
    ['tenang', 'Kurangi gerak dan kilat', 'Lampu sirine ga berkedip cepat, kamera ga goyang, dan animasi dikurangi.'],
    ['kontras', 'Kontras tinggi', 'Tulisan, garis, dan tombol lebih tegas.'],
  ];
</script>

<div class="settings-row">
  <div><strong>Ukuran tulisan</strong><span>Berlaku di semua halaman.</span></div>
  <div class="segmented" role="group" aria-label="Ukuran tulisan">
    {#each [['biasa', 'Biasa'], ['besar', 'Besar'], ['jumbo', 'Jumbo']] as [n, l] (n)}
      <button type="button" aria-pressed={akses.teks === n} onclick={() => (akses.teks = n)}><span><span class="huruf huruf--{n}" aria-hidden="true">A</span>{l}</span></button>
    {/each}
  </div>
</div>
{#each pilihan as [k, judul, ket] (k)}
  <label class="settings-row">
    <span class="akses__isi"><strong>{judul}</strong><span>{ket}</span></span>
    <input class="switch" type="checkbox" role="switch" bind:checked={akses[k]} />
  </label>
{/each}
