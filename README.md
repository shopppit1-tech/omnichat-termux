# OmniChat

Antarmuka chat AI statis untuk OmniRoute. Aplikasi ini benar-benar menghubungkan browser ke API OmniRoute (`/v1/models` dan `/v1/chat/completions`) serta membaca balasan streaming. Tidak ada respons contoh, proxy, backend, atau database Manus.

## Menjalankan OmniRoute di Termux

Gunakan Termux dari F-Droid atau GitHub Releases. OmniRoute mensyaratkan Node.js versi `22.22.2` atau versi `24.x` sampai `26.x` menurut panduan upstream. Di Termux:

```sh
pkg update && pkg upgrade
pkg install nodejs python build-essential git
node --version
npx -y omniroute@latest
```

Dashboard/API OmniRoute secara default tersedia pada `http://localhost:20128`. Tambahkan provider di dashboard OmniRoute. Jika autentikasi API dipakai, buat API key pada menu **Endpoints**.

## Menghubungkan OmniChat

Buka GitHub Pages OmniChat pada browser di HP yang juga menjalankan Termux, pilih ikon pengaturan, masukkan `http://localhost:20128/v1`, dan tempel API key bila server memerlukannya. Pilih **Tes koneksi** untuk membaca katalog model asli, lalu pilih model dan mulai chat. Key hanya dikirim sebagai bearer token ke server OmniRoute yang Anda tentukan.

Jika menggunakan nama domain GitHub Pages akun ini, origin situsnya `https://shopppit1-tech.github.io` (origin tidak menyertakan nama repo atau garis miring). Bila browser menampilkan error CORS, tambahkan origin yang persis itu melalui pengaturan **OmniRoute Dashboard → Security → CORS Allowed Origins**. Jangan memakai wildcard untuk server yang digunakan sehari-hari. Jika memakai fork atau repo dengan pemilik lain, ganti origin sesuai alamat Pages Anda.

`localhost` selalu menunjuk ke perangkat yang menjalankan browser. Untuk akses dari perangkat lain pada Wi-Fi yang sama, gunakan IP lokal HP (misalnya `http://192.168.x.x:20128/v1`) dan batasi akses jaringan dengan baik. Browser Android juga dapat meminta izin akses jaringan lokal atau membatasi HTTP dari situs HTTPS; jika diminta, izinkan akses hanya bila Anda memang mempercayai OmniChat dan mengakses server lokal milik Anda. Jangan mengekspos server OmniRoute ke internet tanpa memahami perlindungan autentikasi dan aksesnya.

## Privasi

Riwayat percakapan dan preferensi tersimpan di `localStorage` browser. Secara default API key disimpan sementara di sesi browser; opsi “Ingat API key” menyimpannya di `localStorage` pada perangkat itu. Data tersebut tidak disinkronkan dan tidak pernah menjadi bagian dari repo atau dikirim ke GitHub Pages. Jangan aktifkan penyimpanan key pada perangkat bersama.

## GitHub Pages

Workflow di `.github/workflows/pages.yml` membangun folder `dist/` dan deploy otomatis saat perubahan didorong ke `main`. Di pengaturan repository, pilih **Settings → Pages → Source: GitHub Actions** bila belum terpilih. Build statis dapat dijalankan lokal dengan `node scripts/build.mjs` dan preview dengan `node scripts/dev.mjs`.
