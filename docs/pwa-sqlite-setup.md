# Setup Cepat: Ionic React + Capacitor SQLite + PWA

## 1. Paket Utama
```bash
npm install @ionic/react @ionic/react-router lucide-react jspdf jsqr qrcode-generator
npm install @capacitor/core @capacitor/app @capacitor/filesystem @capacitor/share
npm install @capacitor-community/sqlite jeep-sqlite sql.js
npm install -D vite-plugin-pwa @capacitor/assets tailwindcss
```

## 2. Dual-Target SQLite (Native Android/iOS + PWA Web)
- **Android / iOS (Capacitor)**: `@capacitor-community/sqlite` menggunakan SQLite native perangkat.
- **PWA (Browser / Installable Web)**: `jeep-sqlite` + `sql.js` WebAssembly (`public/assets/sql-wasm.wasm`) menyimpan database persisten di IndexedDB (`saveToStore('kgs_db')` setelah setiap mutasi).
- **Inisialisasi**: Jalankan `assets/dev/schema.sql` pada migrasi versi 1 saat `openConnection('kgs_db')`.

## 3. Konfigurasi PWA (`vite.config.ts`)
- Salin seluruh isi `assets/pwa/` ke folder `public/assets/pwa/` dan `manifest.webmanifest` ke `public/`.
- Aktifkan `VitePWA({ registerType: 'autoUpdate', workbox: { globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm}'] } })` agar seluruh aset termasuk `sql-wasm.wasm` ter-cache offline 100%.

## 4. Generate Native Icons & Splash (`@capacitor/assets`)
- Salin seluruh isi `assets/capacitor/` ke folder `assets/` di root project Ionic.
- Jalankan `npx capacitor-assets generate --android --ios`.
