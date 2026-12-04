# Rencana OmniChat

## Tujuan dan arsitektur
OmniChat adalah aplikasi chat AI responsif berbahasa Indonesia yang terasa familiar seperti antarmuka chat modern, tanpa meniru merek ChatGPT. Aplikasi disajikan sebagai situs statis agar dapat di-host di GitHub Pages. Tidak ada backend Manus, database, atau proxy yang menerima API key: browser berbicara langsung ke API OpenAI-compatible OmniRoute di Termux melalui endpoint yang dapat diatur, default `http://localhost:20128/v1`.

Pengguna mengatur URL API dan API key lewat panel pengaturan. Kunci hanya disimpan di localStorage browser pada perangkat pengguna, tidak dimasukkan ke kode/repo atau server. Aplikasi memuat model dari `/models`, mengirim percakapan ke `/chat/completions` dengan streaming, dan menyimpan obrolan hanya secara lokal. Jika koneksi langsung terhalang kebijakan browser, panduan aplikasi menjelaskan pemeriksaan koneksi dan CORS/origin OmniRoute.

## Struktur proyek
- `index.html`: kerangka aplikasi dan metadata.
- `src/main.js`: navigasi, koneksi API, daftar model, stream chat, serta localStorage.
- `src/styles.css`: sistem visual responsif desktop dan Android.
- `public/`: ikon, manifest rute, dan aset statis.
- `scripts/dev.mjs`: server preview lokal tanpa backend produk.
- `scripts/build.mjs`: salin berkas frontend menjadi `dist/` untuk GitHub Pages.
- `.github/workflows/pages.yml`: build dan deploy otomatis ke GitHub Pages saat perubahan masuk ke `main`.
- `README.md`: cara memasang OmniRoute di Termux, menghubungkan UI, dan catatan privasi/CORS.

## Desain
Gaya yang dipilih: workspace percakapan minimal modern—sidebar riwayat yang ringkas di desktop, kanvas obrolan lega, serta warna netral hangat dengan aksen hijau kebiruan untuk status koneksi dan aksi utama. Identitas memakai wordmark dan ikon sederhana orisinal; UI mobile mengutamakan tombol mudah dijangkau dan drawer riwayat.

Alternatif gaya: (1) terminal gelap beraksen neon (0,06); (2) editorial terang dengan panel lembut (0,04); (3) kartu glassmorphism warna-warni (0,03).

Prinsip: hirarki percakapan jelas; koneksi dan model selalu terbaca; kontrol pengaturan tidak memenuhi layar; prioritas pada keterbacaan dan aksesibilitas; responsif untuk layar sempit.

Palet bersifat netral dan tenang, dengan hijau lumut sebagai aksen khas OmniChat. Layout memisahkan navigasi riwayat dan satu kolom baca/tulis; di mobile panel navigasi menjadi drawer. Motif khas: wordmark OmniChat, titik status koneksi, dan gelembung pesan yang hemat dekorasi. Interaksi cepat dan langsung, dengan status memuat/mengirim yang nyata serta penghentian streaming. Animasi hanya transisi drawer dan status pendek, tanpa gerak dekoratif terus-menerus. Tipografi memakai system sans-serif agar cepat dimuat; ukuran pesan dan kontrol memiliki kontras/target sentuh yang nyaman. Suara merek: sederhana, ramah, transparan; contoh: “Sambungkan OmniRoute untuk mulai.” dan “Kunci API disimpan hanya di browser ini.” Brand essence: ruang chat ringan untuk OmniRoute di HP; jelas, privat, praktis.

## Batasan dan perilaku penting
- Semua pemanggilan provider melewati OmniRoute milik pengguna; pengguna perlu menambahkan provider dan API key OmniRoute yang sesuai.
- Riwayat chat dan preferensi tersimpan lokal di browser, bukan tersinkron antarperangkat.
- Repo publik hanya memuat kode frontend, workflow Pages, serta panduan; tidak ada API key pengguna.
- GitHub Pages menyajikan HTTPS. Browser/Android dapat menerapkan aturan CORS dan akses jaringan lokal; URL `localhost` bermakna perangkat tempat browser berjalan. Akses dari perangkat lain membutuhkan alamat LAN HP dan konfigurasi OmniRoute yang aman.
