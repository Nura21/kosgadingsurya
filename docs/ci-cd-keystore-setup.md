# Panduan CI/CD & Android Release Keystore (Kosan Gading Surya)

Seluruh pipeline CI/CD terletak di `.github/workflows/`:

1. **`ci.yml`** — Menjalankan ESLint, E2E TypeScript check, Prettier, `tsc`, Vitest unit test, build PWA + audit artefak (`sw.js`, `manifest.webmanifest`, `sql-wasm.wasm`, ikon PWA), serta Playwright E2E (termasuk verifikasi offline mode).
2. **`build-android.yml`** — Membangun `KosanGadingSurya.apk` bertanda tangan keystore permanen (*in-place upgrade ready*) dengan `APP_VERSION_CODE = 100 + GITHUB_RUN_NUMBER` dan `APP_VERSION_NAME = 1.0.<run>`.
3. **`build-ios.yml`** — Membangun `KosanGadingSurya-unsigned.ipa` di runner `macos-latest` (Xcode + Swift Package Manager) siap di-sign/sideload (AltStore / SideStore / TrollStore / Apple Developer).
4. **`deploy-pages.yml`** — Membangun & men-deploy PWA offline-first ke GitHub Pages secara otomatis (subpath otomatis dideteksi dari `actions/configure-pages@v5` atau override melalui repo variable `VITE_BASE_PATH`).

---

## Setup Keystore Permanen Android (Agar Install Ulang / Update APK Tidak Pernah Gagal)

Agar pembaruan APK di perangkat Android selalu bisa diinstal menimpa versi sebelumnya tanpa kehilangan data SQLite lokal, buat **1 keystore permanen** lalu simpan ke GitHub Secrets.

### 1. Generate Keystore (Lakukan Sekali Saja di Mesin Lokal)

```bash
keytool -genkeypair -v \
  -keystore kgs-release.keystore \
  -alias kgs-release \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

> Simpan file `kgs-release.keystore` dan password-nya di tempat yang aman (password manager / backup terenkripsi). File `*.keystore` sudah otomatis di-ignore di `.gitignore` agar tidak pernah ter-commit ke Git.

### 2. Encode Keystore ke Base64

**Windows (PowerShell):**
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("kgs-release.keystore")) | Set-Clipboard
```

**macOS / Linux:**
```bash
base64 -w 0 kgs-release.keystore
```

### 3. Simpan 4 Secrets di GitHub Repository

Buka **Settings → Secrets and variables → Actions → New repository secret**, lalu tambahkan:

| Nama Secret | Nilai |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Output base64 dari file `kgs-release.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | Password keystore yang dibuat pada langkah 1 |
| `ANDROID_KEY_ALIAS` | `kgs-release` (atau alias yang Anda pilih) |
| `ANDROID_KEY_PASSWORD` | Password key yang dibuat pada langkah 1 |

Setelah 4 secret ini terpasang, setiap build pada branch `main` atau tag `v*` akan otomatis menandatangani `KosanGadingSurya.apk` dengan sertifikat yang konsisten sehingga update/install ulang APK selalu berhasil tanpa error konflik signature.
