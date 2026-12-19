# Studio Games Store

Aplikasi web & Android (APK) untuk layanan **Topup & Bongkar Game** via WhatsApp dengan panel admin terpisah (`/admin`) yang tersinkronisasi permanen menggunakan **Firebase Firestore** dan **Google Sign-In**.

`@ 2026 | Aed Studio Creative`

---

## Fitur Utama

- **Topup & Bongkar Cepat**: Formulir pemesanan otomatis ke WhatsApp dengan kode order unik (`PA-XXXXXX-XXXX`).
- **Riwayat Transaksi & Cek Kode Order**: Pelanggan dapat memantau status pesanan dari perangkatnya atau melalui kode order.
- **Panel Admin Terpisah (`/admin`)**:
  - Login aman menggunakan Google Sign-In khusus akun pemilik.
  - Kelola produk, gambar unggahan (dikompres otomatis), kategori, harga & rate harian, rekening pembayaran/pencairan, dan status pesanan.
  - Seluruh perubahan tersimpan permanen di Firebase Firestore.
- **Panduan, Tentang Aplikasi & Kebijakan Privasi**: Lengkap dan ringan untuk layar ponsel maupun aplikasi Android.

---

## Build APK Android Otomatis di GitHub Actions

Repository ini sudah dilengkapi konfigurasi **Capacitor** (`capacitor.config.json`), aset **Icon & Splash Screen** bertema ungu-hijau (`resources/icon.png` & `resources/splash.png`), serta workflow **GitHub Actions** (`.github/workflows/build-android-apk.yml`) untuk mem-build file APK yang sudah ditandatangani (*signed release APK*).

### Identitas Keystore

| Field | Nilai |
| --- | --- |
| Nama File Keystore | `signing.keystore` |
| Key Alias | `AED` |
| Signer's Full Name (`CN`) | `AED STUDIO CREATIVE` |
| Organizational Unit (`OU`) | `MALANGBONG` |
| Organization (`O`) | `GARUT` |
| Country Code (`C`) | `ID` |

> **Keamanan:** Jangan pernah menulis atau mengunggah `signing.keystore`, **Key Store Password**, maupun **Key Password** ke dalam file repository, kode sumber, atau `README.md`. Simpan semuanya di **GitHub Repository Secrets**.

---

### 1. Siapkan `signing.keystore` (Sekali Saja)

Jika Anda belum memiliki file `signing.keystore`, buat secara lokal dengan perintah berikut (ganti `<PASSWORD_ANDA>` dengan password Anda sendiri):

```bash
keytool -genkeypair -v \
  -storetype JKS \
  -keystore signing.keystore \
  -alias AED \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass "<PASSWORD_ANDA>" \
  -keypass "<PASSWORD_ANDA>" \
  -dname "CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID"
```

Ubah file `signing.keystore` menjadi teks Base64:

- **Linux / macOS:**
  ```bash
  base64 -w 0 signing.keystore > signing.keystore.b64
  ```
- **Windows (PowerShell):**
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("signing.keystore")) | Set-Content signing.keystore.b64
  ```

---

### 2. Tambahkan GitHub Repository Secrets

Buka repository GitHub Anda → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, lalu tambahkan:

| Nama Secret | Isi |
| --- | --- |
| `KEYSTORE_PASSWORD` | Password *keystore* Anda *(wajib)* |
| `KEY_PASSWORD` | Password *key alias* Anda *(wajib)* |
| `KEY_ALIAS` | `AED` *(opsional, default: `AED`)* |
| `KEYSTORE_BASE64` | Isi teks Base64 dari `signing.keystore` *(disarankan agar APK bisa selalu di-update tanpa uninstall)* |

---

### 3. Jalankan Build APK

APK akan otomatis di-build setiap kali:
- Ada `push` ke branch `main` atau `master`,
- Anda menekan **Actions** → **Build Android APK** → **Run workflow**, atau
- Anda membuat tag versi seperti `v1.0.0` (file APK otomatis terlampir pada menu **Releases**).

Setelah workflow selesai, unduh APK melalui:
**Tab Actions** → pilih workflow terbaru → bagian **Artifacts** → **`StudioGamesStore-APK`**.

---

## Catatan Penting Login Admin di APK & Web

- Pastikan file `firebase-applet-config.json` tetap ada di root repository agar koneksi Firebase Firestore & Google Sign-In berfungsi.
- Untuk deployment web (mis. Vercel), tambahkan domain aplikasi Anda ke **Firebase Console → Authentication → Settings → Authorized domains**.
- File sensitif seperti `*.keystore`, `*.jks`, `data/admin.json`, `.env*`, file `*.zip`, dan gambar screenshot sudah otomatis diabaikan di `.gitignore`.

---

## Pengembangan Lokal

```bash
npm install
npm run dev
```

Build web produksi:

```bash
npm run build
```
