# Siapkan Suwayomi untuk aplikasi desktop

Script ini menyalin / mengunduh `Suwayomi-Server.jar` ke `electron/resources/suwayomi/`
supaya ikut dibundel saat aplikasi desktop di-build.

```powershell
# jalankan dari root proyek
powershell -ExecutionPolicy Bypass -File electron/prepare-suwayomi.ps1
```

Setelah jar ada, build installer dengan:

```powershell
npm run desktop:dist
```

Hasil installer ada di `release/`.
