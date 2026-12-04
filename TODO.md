# TODO OmniChat

- [x] Antarmuka chat AI nyaman di layar HP — aplikasi berbahasa Indonesia, bergaya chat modern, menampilkan percakapan, input pesan, status, serta kontrol responsif untuk Android dan desktop.
- [x] Koneksi OmniRoute Termux — UI membaca model dari `/v1/models`, mengirim pesan ke `/v1/chat/completions` dengan streaming, menggunakan URL default `http://localhost:20128/v1`, dan menerima API key opsional sesuai konfigurasi server. Pemanggilan nyata sudah diimplementasikan; pengujian end-to-end memerlukan OmniRoute aktif di Termux pengguna.
- [x] Riwayat dan privasi browser — percakapan tersimpan lokal di browser; key sementara di sesi browser atau, bila dipilih, di localStorage perangkat; tidak ada key di kode/repo atau server web.
- [ ] Repo publik dan GitHub Pages — sumber telah memiliki build statis dan workflow deploy; repo GitHub publik dan deploy Pages belum diselesaikan.
