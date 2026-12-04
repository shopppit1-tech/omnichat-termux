# Rencana OmniChat

## Tujuan dan arsitektur

OmniChat adalah aplikasi chat AI responsif berbahasa Indonesia yang terasa familiar seperti antarmuka chat modern, tanpa meniru merek ChatGPT. Aplikasi statis di-host di GitHub Pages. Tidak ada backend, database, atau proxy yang menerima API key: browser berbicara langsung ke API OpenAI-compatible OmniRoute di Termux, default `http://localhost:20128/v1`.

Saat aplikasi dibuka, frontend mengambil `/models` secara otomatis dan menggunakan model valid pertama yang dikembalikan; tidak ada kontrol pemilihan model. Percakapan dikirim ke `/chat/completions` dengan streaming dan disimpan hanya secara lokal. Pengguna tetap dapat mengubah URL API atau memasukkan API key melalui pengaturan. Jika koneksi terhalang browser, panduan menjelaskan CORS, jaringan lokal, dan keamanan host.

PWA menggunakan manifest dan service worker milik aplikasi. Saat online, app shell (HTML, CSS, JavaScript, manifest, favicon, dan ikon) memakai strategi network-first agar reload selalu mengambil versi terbaru; cache menjadi fallback offline. Service worker segera mengambil alih saat diperbarui, aplikasi mengecek pembaruan ketika dibuka/kembali foreground serta berkala saat terlihat, dan reload otomatis ketika controller baru aktif. Tombol **Muat ulang** juga memaksa pengecekan service worker lalu memuat halaman ulang. Service worker hanya melayani berkas app shell same-origin; request API OmniRoute tidak di-cache atau diintersepsi.

Tombol **Buka Termux** memakai Android Intent URI dari tindakan pengguna untuk membuka aplikasi Termux. Panel Termux menampilkan dan dapat menyalin urutan lengkap `pkg update`, instalasi Node/build tools, cek versi Node, dan perintah start aman. PWA tidak dapat mengeksekusi shell atau menyalakan server secara langsung karena tidak memiliki izin Android `RUN_COMMAND`; pengguna menempel perintah secara manual. Saat PWA kembali foreground, koneksi dan pemeriksaan update dicoba lagi.

## Struktur proyek

- `index.html`: kerangka aplikasi, metadata PWA, indikator status, dan tombol peluncur Termux.
- `src/main.js`: navigasi, auto-connect, pemilihan model pertama, streaming, riwayat localStorage, clipboard, tombol refresh manual, serta pemeriksaan lifecycle service worker.
- `src/styles.css`: sistem visual responsif desktop dan Android.
- `public/manifest.webmanifest`: metadata PWA dan rujukan ikon dengan path relatif agar cocok di subpath GitHub Pages.
- `public/service-worker.js`: app shell network-first dengan fallback cache offline; request API tidak disentuh.
- `public/icons/`: ikon PNG 192×192 dan 512×512 untuk instalasi PWA.
- `public/`: juga memuat favicon SVG dan manifest rute.
- `scripts/dev.mjs`: preview statis lokal, termasuk MIME type manifest.
- `scripts/build.mjs`: salin berkas frontend menjadi `dist/` untuk GitHub Pages.
- `.github/workflows/pages.yml`: validasi build; GitHub Pages menerbitkan branch `main` dari root repository.
- `README.md`: instalasi PWA, cara menjalankan OmniRoute secara lokal, CORS, keamanan, privasi, dan referensi teknis.

## Desain

Gaya yang dipilih: workspace percakapan minimal modern—sidebar riwayat yang ringkas di desktop, kanvas obrolan lega, serta warna netral hangat dengan aksen hijau kebiruan untuk status koneksi dan aksi utama. Identitas memakai wordmark dan ikon sederhana orisinal; UI mobile mengutamakan tombol mudah dijangkau dan drawer riwayat.

Alternatif gaya: (1) terminal gelap beraksen neon (0,06); (2) editorial terang dengan panel lembut (0,04); (3) kartu glassmorphism warna-warni (0,03).

Prinsip: hirarki percakapan jelas; status auto-connect mudah dibaca; tidak membebani pengguna dengan pilihan model; pengaturan koneksi tidak memenuhi layar; responsif dan mudah diakses. Palet netral dan tenang dengan hijau lumut sebagai aksen khas. Layout memisahkan navigasi riwayat dan satu kolom baca/tulis; di mobile panel navigasi menjadi drawer. Motif khas: wordmark OmniChat, titik status koneksi, dan komponen pesan sederhana. Interaksi cepat dan langsung, dengan status memuat/mengirim yang nyata serta penghentian streaming. Animasi terbatas pada transisi drawer dan status pendek. Tipografi sistem menjaga pemuatan ringan. Suara merek sederhana dan ramah; contoh: “Saya sedang menyambungkan OmniRoute.” dan “Model aktif dipilih otomatis.” Brand essence: ruang chat ringan untuk OmniRoute di HP; jelas, privat, praktis.

## Batasan dan perilaku penting

- Semua pemanggilan provider melewati OmniRoute milik pengguna; provider/model harus tersedia di dashboard OmniRoute.
- Riwayat dan preferensi tersimpan lokal pada browser perangkat, bukan tersinkron antarakun/perangkat.
- Repo publik hanya memuat kode frontend, workflow Pages, aset PWA, serta panduan; tidak ada API key pengguna.
- GitHub Pages menyajikan HTTPS. Browser menerapkan CORS dan kebijakan akses jaringan lokal; URL `localhost` bermakna perangkat tempat browser berjalan.
- Untuk PWA di perangkat yang sama, jalankan OmniRoute dengan host `127.0.0.1`. Jangan expose server tanpa API key; akses LAN memerlukan autentikasi dan pembatasan jaringan.
- PWA dapat meluncurkan aplikasi Termux melalui Intent setelah sentuhan pengguna, tetapi tidak dapat menjalankan perintah shell atau menyalakan server. Pengguna menempel perintah startup secara manual.
- Service worker tidak pernah cache atau mengintersepsi permintaan API; fitur AI tidak berfungsi offline meski UI dapat terbuka.
