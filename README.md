# OmniChat

Antarmuka chat AI statis untuk OmniRoute di Termux. Aplikasi ini benar-benar memanggil `/v1/models` dan `/v1/chat/completions`, serta menampilkan balasan streaming. Tidak ada respons contoh, backend, proxy, atau database Manus. Model pertama yang dikembalikan API dipilih otomatis; pengguna tidak perlu memilih model.

## Pasang sebagai aplikasi

Buka [OmniChat di GitHub Pages](https://shopppit1-tech.github.io/omnichat-termux/) lewat Chrome Android. Buka menu tiga titik Chrome, lalu pilih **Install app** atau **Tambahkan ke layar utama**. Setelah terpasang, buka OmniChat dari ikon di layar utama.

Saat online, app shell mengambil HTML, JavaScript, CSS, manifest, dan ikon versi terbaru ketika dimuat ulang; cache lokal hanya menjadi fallback offline. PWA memeriksa pembaruan saat dibuka/dikembalikan ke foreground dan berkala saat aktif, lalu memuat ulang setelah service worker baru mengambil alih. Gunakan tombol **Muat ulang** di header bila ingin memaksa cek dan reload sekarang. Permintaan API OmniRoute tidak pernah masuk cache; untuk mengirim pesan, server dan provider AI tetap harus aktif.

## Jalankan OmniRoute dengan aman di Termux

Jika baru menyiapkan Termux, jalankan urutan berikut di aplikasi Termux. Paket build tools diperlukan untuk dependensi native. Versi Node.js yang didukung ialah `22.22.2` atau `24.x` sampai `26.x`:

```sh
pkg update && pkg upgrade -y
pkg install -y nodejs python build-essential git
node --version
OMNIROUTE_SERVER_HOST=127.0.0.1 npx -y omniroute@latest
```

Jika OmniRoute sudah terpasang, cukup jalankan baris terakhir. Perintah tersebut membatasi server ke perangkat itu sendiri. Ini cocok untuk PWA yang dibuka di HP yang sama. Dashboard dan API OmniRoute secara default tersedia di `http://localhost:20128` dan `http://localhost:20128/v1`. Tambahkan provider di dashboard. Jika autentikasi API aktif, buat key di menu **Endpoints**.

Aplikasi memiliki tombol **Termux** untuk membuka aplikasi Termux. Tombol itu tidak dapat menjalankan perintah shell sendiri: PWA berjalan di browser dan tidak memiliki izin Android `RUN_COMMAND`. Di pengaturan OmniChat ada tombol **Salin perintah**. Setelah Termux terbuka, tempel perintah tersebut dan tekan Enter. Ketika kembali ke OmniChat, aplikasi akan mencoba tersambung lagi.

Jika OmniRoute saat ini sudah berjalan dengan pesan `OmniRoute is running!`, servernya aktif. Untuk mengganti proses yang sebelumnya mendengarkan di `0.0.0.0`, hentikan dengan `Ctrl+C` di Termux lalu jalankan perintah aman di atas. Ikat server ke `0.0.0.0` hanya bila memang perlu diakses perangkat lain; dalam hal itu, wajibkan API key dan batasi akses jaringan.

## Koneksi otomatis dan CORS

Saat aplikasi dibuka, OmniChat otomatis meminta daftar model dari `http://localhost:20128/v1/models` dan memakai model aktif pertama. Jika server mengembalikan daftar kosong, aktifkan provider/model di dashboard OmniRoute. Untuk mengubah URL atau menambahkan API key, buka ikon pengaturan. Pada HP yang sama, URL default-nya adalah `http://localhost:20128/v1`.

Jika browser menampilkan error CORS, tambahkan origin persis `https://shopppit1-tech.github.io` melalui **OmniRoute Dashboard → Security → CORS Allowed Origins**. Origin tidak menyertakan nama repo atau garis miring. Jangan menggunakan wildcard untuk penggunaan rutin. Jika situs dibuka dari fork atau pemilik repo lain, ganti origin dengan origin Pages yang sesuai.

`localhost` selalu mengarah ke perangkat yang membuka browser. Untuk mengakses dari perangkat lain di Wi-Fi, gunakan IP LAN HP hanya setelah mengaktifkan akses jaringan dengan sengaja, mengharuskan API key, dan membatasi siapa yang dapat mencapai server. Jangan membuka server tanpa autentikasi ke jaringan publik. Browser Android dapat meminta izin jaringan lokal atau membatasi HTTP dari halaman HTTPS; izinkan hanya jika Anda memang mempercayai koneksi lokal tersebut.

## Catatan error `sharp`

Jika log Termux menyebut `sharp` tidak tersedia untuk `android-arm64`, tetapi kemudian menampilkan `OmniRoute is running!`, server sudah berhasil berjalan. Peringatan `sharp` dapat membuat fitur gambar terganggu; itu tidak otomatis berarti chat teks gagal. Uji koneksi di OmniChat atau kirim pesan teks untuk memastikan endpoint API berfungsi.

## Privasi

Riwayat percakapan dan preferensi tersimpan di `localStorage` browser pada perangkat itu dan tidak disinkronkan antarperangkat atau akun. Secara default API key disimpan sementara dalam sesi browser; jika memilih **Ingat API key**, key disimpan lokal di browser. Key tidak masuk repo, GitHub Pages, atau server web. Jangan simpan key di perangkat bersama.

## Build dan publikasi

GitHub Pages saat ini menerbitkan branch `main` dari folder root repository. Karena itu `manifest.webmanifest`, `service-worker.js`, `favicon.svg`, dan `icons/` juga tersedia di root, selain sumber aset di `public/`; pertahankan salinannya tetap sama saat mengubah aset PWA. GitHub menerbitkan perubahan root setelah push ke `main`. Workflow `.github/workflows/pages.yml` memeriksa bahwa build `dist/` berhasil. Build lokal: `npm run build`; preview: `npm run dev`.

## Sumber teknis

- [Panduan Termux OmniRoute upstream](https://github.com/opper-ai/provider-omniroute/blob/release/v3.8.51/docs/guides/TERMUX_GUIDE.md)
- [Panduan CORS OmniRoute](https://github.com/cheaper-inference/OmniRoute/blob/release/v3.8.54/docs/security/CORS.md)
- [Termux RUN_COMMAND Intent](https://github.com/termux/termux-app/wiki/RUN_COMMAND-Intent) menjelaskan izin Android dan `allow-external-apps` yang diperlukan untuk aplikasi native eksternal menjalankan perintah.
- [Chrome Android Intents](https://developer.chrome.com/docs/android/intents) menjelaskan peluncuran aplikasi melalui Intent URI setelah interaksi pengguna.
- [Android deep links](https://developer.android.com/training/app-links/create-deeplinks) menjelaskan pemetaan URI ke aplikasi Android.
