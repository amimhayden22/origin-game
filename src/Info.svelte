<script>
  import Ikon from './Ikon.svelte';
  let { halaman, kembali } = $props();
</script>

<article class="gim-info stack">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>{halaman === 'privasi' ? 'Kebijakan Privasi' : halaman === 'syarat' ? 'Syarat Penggunaan' : 'Cara Bermain'}</h1>
  </div>

  {#if halaman === 'privasi'}
    <p>Main di sini ga perlu akun. Kami ga minta nama, email, atau data pribadi lainnya.</p>
    <h2>Yang disimpan di HP atau laptopmu</h2>
    <p>Rekor semua game, pilihan tema, dan pengaturan disimpan di browser. Ada juga tanggal terakhir kamu mampir, biar ga dihitung dua kali. Datanya ga dikirim ke mana-mana, dan bakal hilang kalau data situs di browser dihapus.</p>
    <h2>Tombol bagikan</h2>
    <p>Teks skor atau ajakan baru keluar dari perangkatmu kalau kamu sendiri yang mengirimnya lewat aplikasi pilihanmu.</p>
    <h2>Fotomu</h2>
    <p>Foto dari tombol Fotoku cuma diproses di perangkatmu. Ga diunggah dan ga disimpan.</p>
    <h2>Hitungan pengunjung</h2>
    <p>Kami menghitung berapa pengunjung per hari, bulan, dan tahun, sama game mana yang paling sering dibuka. Yang kami lihat cuma jumlahnya, bukan siapa orangnya. Ga ada iklan dan ga ada cookie.</p>
    <p>Angkanya dititipkan ke layanan penghitung pihak ketiga bernama Abacus. Seperti situs lain yang dihubungi browsermu, layanan itu bisa melihat alamat IP. Kalau browsermu mengaktifkan "Jangan Lacak" atau Global Privacy Control, kunjunganmu ga dihitung.</p>
    <h2>Penyedia hosting</h2>
    <p>Web ini ditaruh di GitHub Pages, yang punya aturan data sendiri.</p>
  {:else if halaman === 'syarat'}
    <h2>Penggunaan</h2>
    <p>Game ini gratis, buat hiburan aja. Silakan dimainkan untuk keperluan pribadi.</p>
    <h2>Foto yang kamu pakai</h2>
    <p>Pakai foto milik sendiri atau foto yang memang boleh kamu pakai.</p>
    <h2>Ketersediaan</h2>
    <p>Game disediakan apa adanya. Isinya bisa berubah, dan rekor bisa hilang kalau data browser dihapus.</p>
  {:else}
    <h2>Puzzle Geser Jadul</h2>
    <ol>
      <li>Ketuk kepingan yang sebaris atau sekolom dengan kotak kosong buat menggesernya.</li>
      <li>Susun sampai sama kayak gambar contoh.</li>
      <li>Nyalakan Nomor kalau bingung urutannya.</li>
    </ol>
    <h2>Menara Koperasi</h2>
    <ol>
      <li>Tekan Mulai, lalu ketuk area game atau tekan Spasi buat menjatuhkan gedung.</li>
      <li>Pas di tengah? Dapat bonus poin.</li>
      <li>Kalau meleset jauh atau menaranya kemiringan, nyawa berkurang satu.</li>
    </ol>
    <h2>Bola Mantul</h2>
    <ol>
      <li>Gerak pakai tombol kiri, kanan, dan Lompat.</li>
      <li>Ambil semua cincin biar pintu keluar kebuka.</li>
      <li>Hindari duri. Balok biru bikin mantul tinggi, pompa bikin bola jadi besar atau kecil.</li>
      <li>Keyboard: panah atau WASD, Spasi buat lompat, Esc buat jeda, R buat ulang level, Enter buat lanjut di menu.</li>
    </ol>
    <h2>Ular Jadul</h2>
    <ol>
      <li>Gerakin ular pakai tombol arah atau geser jari di layar.</li>
      <li>Makan titik biar tambah panjang. Serangga bonus muncul sebentar, kejar sebelum hilang.</li>
      <li>Jangan nabrak badan sendiri. Di mode "Ada tembok", nabrak tembok juga kalah.</li>
      <li>Keyboard: panah, WASD, atau 2 4 6 8. Spasi buat jeda.</li>
    </ol>
    <h2>Bola Turun</h2>
    <ol>
      <li>Gerakin bola ke kiri dan kanan biar mendarat di lantai.</li>
      <li>Lantai berduri dan atap bikin nyawa berkurang. Lantai oranye bergerak.</li>
      <li>Keyboard: panah kiri dan kanan, atau A dan D.</li>
    </ol>
    <h2>Tembak Angkasa</h2>
    <ol>
      <li>Pesawat nembak otomatis. Kamu cuma perlu menghindar dan mengarahkan.</li>
      <li>Habisin semua musuh, lalu kalahkan bos buat naik gelombang.</li>
      <li>Kotak 2x bikin tembakan ganda, kotak + nambah nyawa.</li>
      <li>Keyboard: panah atau WASD. Esc buat jeda.</li>
    </ol>
    <h2>Bantuan aksesibilitas</h2>
    <ol>
      <li>Tekan tombol Tampilan di pojok atas buat buka pengaturannya. Gambarnya orang dalam lingkaran. Berlaku di semua game, dan tema terang atau gelap juga ada di situ.</li>
      <li>Tempo santai bikin game 30% lebih pelan. Sekali tekan bikin tombol arah dan sirine ga perlu ditahan.</li>
      <li>Kurangi gerak dan kilat cocok buat yang gampang pusing atau sensitif sama lampu berkedip.</li>
      <li>Ada juga ukuran tulisan Besar dan Jumbo, sama kontras tinggi.</li>
    </ol>
    <h2>Simulator Pejabat Konoha</h2>
    <ol>
      <li>Kamu di mobil pejabat plat K 1, dikawal patwal. Geser kiri dan kanan buat ganti lajur.</li>
      <li>Tahan sirine biar kendaraan di depan minggir. Klakson buat yang dekat saja. Kalau kamu sabar antre, mobil di depan juga bakal ngasih jalan.</li>
      <li>Energi sirine habis? Ambil petir kuning di jalan, energinya jadi pulih lebih cepat.</li>
      <li>Berangkatnya cerah, tapi di tengah jalan bisa tiba-tiba hujan. Jalannya jadi basah, nanti kering lagi.</li>
      <li>Senggolan, klakson, dan sirine bikin protes warga naik. Kalau penuh, kamu dihentikan. Nyetir santun bikin warga reda lagi.</li>
      <li>Yang kesenggol pasti marah dan nyegat di depan mobilmu. Pejabatnya turun buat minta maaf, baru iring-iringan boleh jalan lagi. Kalau yang kesenggol motor, pengendaranya sampai gedor-gedor pintu K 1.</li>
      <li>Sampai di Balai Warga (5.000 m), gerbangnya dibuka, iring-iringan masuk sendiri, lalu kamu dapat rapor. Makin banyak salip santun, makin tinggi nilainya.</li>
      <li>Keyboard: panah buat belok, S (tahan) buat sirine, K atau Spasi buat klakson, F buat layar penuh.</li>
      <li>Buka Pengaturan di menu game atau waktu jeda buat milih grafik: Rendah buat HP lama, Sedang buat HP, Tinggi buat laptop. Kalau perangkatnya keberatan, game turun sendiri ke pilihan yang lebih ringan.</li>
    </ol>
    <h2>Main pakai keyboard</h2>
    <p>Pindah tombol dan kepingan pakai Tab, pilih pakai Enter. Di Menara Koperasi, tekan Spasi buat menjatuhkan gedung.</p>
  {/if}
</article>
