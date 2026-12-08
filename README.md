# SI-PATUH Air Tanah — Provinsi Sulawesi Barat

Aplikasi Web Full-Stack (Next.js + Prisma + SQLite) untuk Pelaporan, Verifikasi, dan Penilaian Tingkat Kepatuhan Wajib Pajak (WP) Pengusahaan Air Tanah khusus wilayah **Provinsi Sulawesi Barat**.

## Fitur Utama

1. **Login Multi-Peran (Wajib Pajak & Super Admin)**
   - Login menggunakan **Alamat Email** atau **Nomor HP** beserta **Password** (dengan tombol ikon mata show/hide).
2. **Pendaftaran Wajib Pajak (Khusus Sulawesi Barat)**
   - Nama Usaha & Nama Pemilik Usaha
   - Alamat Usaha khusus 6 Kabupaten di Sulawesi Barat (*Mamuju, Majene, Polewali Mandar, Mamasa, Mamuju Tengah, Pasangkayu*) beserta daftar Kecamatan.
   - Kategori Pengusahaan Air Tanah (`> 10 m³/hari` vs `≤ 10 m³/hari`).
   - Input terstruktur **Tanggal, Bulan, dan Tahun Izin** serta **Masa Berlaku Izin** (dengan hitung cepat +3/+5 tahun & pratinjau status izin).
   - Email, Nomor HP, Password (dengan ikon mata), dan Konfirmasi Password (dengan ikon mata).
3. **Sistem Nilai Skor Kepatuhan (Skala 0 – 100)**
   - **Kategori > 10 m³/hari (7 Indikator = 100 Poin):**
     - Kewajiban Pembayaran Pajak Bulanan (20 poin)
     - Pelaporan Debit Perbulan (15 poin)
     - Pelaporan Muka Air Tanah Bulanan (15 poin)
     - Kewajiban Sumur Resapan / Sumur Pantau (15 poin)
     - Pemasangan Meteran Air / Water Meter (10 poin)
     - Masa Berlaku Izin WP (10 poin)
     - Pengukuran Uji Kualitas Air Tanah (15 poin)
   - **Kategori ≤ 10 m³/hari (4 Indikator = 100 Poin):**
     - Kewajiban Pembayaran Pajak Bulanan (35 poin)
     - Kewajiban Sumur Resapan (25 poin)
     - Pemasangan Meteran Air / Water Meter (20 poin)
     - Masa Berlaku Izin WP (20 poin)
   - **Predikat Tingkat Kepatuhan:**
     - `85 – 100`: **Sangat Patuh**
     - `70 – 84`: **Patuh**
     - `50 – 69`: **Cukup Patuh**
     - `< 50`: **Tidak Patuh**
4. **Peringatan & Notifikasi 6 Bulan Sebelum Masa Berlaku Izin Berakhir**
   - Banner peringatan otomatis di Portal WP, lonceng notifikasi, dan tab khusus *Monitoring Peringatan Izin* di Dashboard Super Admin.
5. **Alur Verifikasi Bukti & Rekap Super Admin**
   - WP mengunggah laporan dan bukti (JPG/PNG/WEBP/PDF).
   - Super Admin memeriksa lampiran dan menyetujui/menolak (beserta catatan perbaikan).
   - Super Admin melihat statistik se-Sulawesi Barat per kabupaten, detail skor tiap pengusaha, dan dapat mengekspor rekapitulasi ke **CSV / Excel**.

## Cara Menjalankan

```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Buka di browser: `http://localhost:3000`

## Akun Demo Bawaan

| Peran | Email | Nomor HP | Password |
|---|---|---|---|
| **Super Admin** | `admin@sulbarprov.go.id` | `08114100001` | `admin123` |
| **WP >10 m³ (Izin ≤6 Bln)** | `amdk.mandar@sulbar.id` | `081342002002` | `wp123456` |
| **WP >10 m³ (Sangat Patuh)** | `hotel.maleo@sulbar.id` | `081242001001` | `wp123456` |
| **WP >10 m³ (Izin Kadaluarsa)** | `sawit.pasangkayu@sulbar.id` | `082142003003` | `wp123456` |
| **WP ≤10 m³ (Sangat Patuh)** | `depot.majene@sulbar.id` | `085242004004` | `wp123456` |
| **WP ≤10 m³ (Izin ≤6 Bln)** | `villa.mamasa@sulbar.id` | `085342005005` | `wp123456` |
| **WP ≤10 m³ (Tidak Patuh)** | `cucimobil.mateng@sulbar.id` | `082242006006` | `wp123456` |
