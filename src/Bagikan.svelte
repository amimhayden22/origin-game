<script>
  import Ikon from './Ikon.svelte';
  import { TAUTAN_GIM } from './config.js';
  import { ikonSosmed } from './lib/sosmed.js';
  let { teks, label = 'Bagikan', kelas = 'btn--secondary' } = $props();
  let dlg;
  let status = $state('');
  const id = 'bagikan-' + Math.random().toString(36).slice(2, 8);

  // tautan cuma disertakan kalau game sudah online di alamat sendiri
  const alamat = TAUTAN_GIM || /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) ? location.origin + location.pathname : '';
  const pesan = $derived(alamat ? `${teks} ${alamat}` : teks);
  const q = encodeURIComponent;
  // salin: true = situsnya ga punya tautan bagikan teks, jadi pesan disalin dulu lalu situsnya dibuka
  const tujuan = $derived([
    { nama: 'WhatsApp', ikon: 'whatsapp', href: `https://wa.me/?text=${q(pesan)}` },
    { nama: 'Telegram', ikon: 'telegram', href: `https://t.me/share/url?url=${q(alamat || ' ')}&text=${q(teks)}` },
    { nama: 'X', ikon: 'x', href: `https://twitter.com/intent/tweet?text=${q(teks)}${alamat ? `&url=${q(alamat)}` : ''}` },
    { nama: 'Threads', ikon: 'threads', href: `https://www.threads.com/intent/post?text=${q(pesan)}` },
    alamat
      ? { nama: 'Facebook', ikon: 'facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${q(alamat)}&quote=${q(teks)}` }
      : { nama: 'Facebook', ikon: 'facebook', href: 'https://www.facebook.com/', salin: true },
    { nama: 'Instagram', ikon: 'instagram', href: 'https://www.instagram.com/', salin: true },
  ]);
  const bisaShare = typeof navigator !== 'undefined' && !!navigator.share;

  function buka() { status = ''; dlg.showModal(); }
  async function salin(isi, nama) {
    try { await navigator.clipboard.writeText(isi); status = `${nama} udah disalin, tinggal tempel!`; }
    catch { status = 'Ga bisa nyalin otomatis. Blok teks di atas, terus salin manual ya.'; }
  }
  // geser header ke bawah buat nutup (khusus layar HP, saat modal tampil sebagai sheet)
  let y0 = null, dy = 0;
  const sheet = () => matchMedia('(max-width: 40rem)').matches;
  function mulaiTarik(e) {
    if (!sheet() || e.target.closest('button')) return;
    y0 = e.clientY; dy = 0; e.currentTarget.setPointerCapture(e.pointerId); dlg.style.transition = 'none';
  }
  function tarik(e) {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0); dlg.style.translate = `0 ${dy}px`;
  }
  function lepas() {
    if (y0 === null) return;
    const tutup = dy > 90; y0 = null;
    dlg.style.transition = 'translate .18s ease-out';
    if (tutup) { dlg.style.translate = '0 100%'; setTimeout(() => { dlg.close(); reset(); }, 170); }
    else dlg.style.translate = '';
  }
  function reset() { dlg.style.translate = ''; dlg.style.transition = ''; dy = 0; y0 = null; }
  async function lewatHp() {
    try { await navigator.share({ text: pesan }); dlg.close(); } catch {}
  }
</script>

<button class="btn {kelas}" type="button" onclick={buka}><Ikon nama="share" />{label}</button>

<dialog class="dialog dialog--sm" bind:this={dlg} onclose={reset} aria-labelledby={id} onclick={(e) => e.target === dlg && dlg.close()}>
  <form class="dialog__form" method="dialog">
    <div class="dialog__header bagikan__tarik" onpointerdown={mulaiTarik} onpointermove={tarik} onpointerup={lepas} onpointercancel={lepas}>
      <span class="bagikan__pegangan" aria-hidden="true"></span>
      <h2 {id}>Bagikan ke temen</h2>
      <button class="close-btn" type="button" onclick={() => dlg.close()} aria-label="Tutup"><Ikon nama="x" /></button>
    </div>
    <div class="dialog__scroll bagikan">
      <textarea class="textarea" rows="3" readonly aria-label="Pesan yang dibagikan" onfocus={(e) => e.target.select()}>{pesan}</textarea>
      <div class="bagikan__salin">
        <button class="btn btn--primary btn--sm" type="button" disabled={!alamat} onclick={() => salin(alamat, 'Tautan')}><Ikon nama="link" />Salin tautan</button>
      </div>
      {#if !alamat}<p class="bagikan__catatan">Tautan game aktif setelah game ini online. Sementara itu, kirim lewat pilihan di bawah.</p>{/if}
      <p class="bagikan__judul">Atau kirim lewat</p>
      <div class="bagikan__tujuan">
        {#each tujuan as t (t.nama)}
          <a class="tujuan" href={t.href} target="_blank" rel="noopener noreferrer" onclick={() => t.salin && (alamat ? salin(alamat, 'Tautan') : salin(pesan, 'Pesan'))}>
            <svg class="tujuan__ikon" viewBox="0 0 24 24" aria-hidden="true"><path d={ikonSosmed[t.ikon]} fill="currentColor" /></svg>
            <span>{t.nama}</span>
          </a>
        {/each}
        {#if bisaShare}<button class="tujuan" type="button" onclick={lewatHp}><span class="tujuan__ikon tujuan__ikon--lain"><Ikon nama="share" /></span><span>Lainnya</span></button>{/if}
      </div>
      <p class="bagikan__status" role="status">{status}</p>
    </div>
  </form>
</dialog>
