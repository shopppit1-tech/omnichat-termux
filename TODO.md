# TODO OmniChat

- [x] Antarmuka chat AI nyaman di layar HP — aplikasi berbahasa Indonesia menampilkan percakapan, input pesan, status koneksi, riwayat, serta kontrol responsif untuk Android dan desktop.
- [x] Koneksi OmniRoute otomatis tanpa pemilihan model — saat dibuka, aplikasi meminta `/v1/models`, memilih model valid pertama yang dikembalikan, serta mengirim chat nyata ke `/v1/chat/completions` dengan streaming; URL default `http://localhost:20128/v1`; koneksi dicoba ulang ketika PWA kembali foreground. Uji percakapan end-to-end tetap memerlukan server Termux pengguna aktif.
- [x] Riwayat dan privasi browser — percakapan tersimpan lokal di browser; key sementara dalam sesi browser atau, bila dipilih, di localStorage perangkat; tidak ada key di kode/repo atau server web.
- [x] PWA yang dapat dipasang — manifest berisi metadata, ikon 192×192 dan 512×512 serta path relatif; service worker menyediakan app shell offline; request API OmniRoute tidak disimpan ke cache atau diintersepsi.
- [x] Akses Termux dari aplikasi — tombol membuka app Termux melalui Intent URI setelah tindakan pengguna; panel memberi urutan lengkap `pkg update`, instalasi Node.js/build tools, cek versi, dan perintah start aman, dengan tombol salin setup lengkap atau start saja; PWA menjelaskan bahwa browser tidak dapat menjalankan shell dan pengguna harus menempel perintah di Termux.
- [x] Repo publik dan GitHub Pages — repo `shopppit1-tech/omnichat-termux` publik; halaman aktif di `https://shopppit1-tech.github.io/omnichat-termux/`; workflow GitHub Actions deploy dari `main`.
