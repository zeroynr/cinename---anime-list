# Laporan Rekapitulasi UAT & System Usability Scale (SUS) — DATA DUMMY

> **Catatan Penting:** Dokumen ini menggunakan **data dummy (simulasi)** untuk 20 responden sesuai permintaan pengujian, bukan hasil survei responden manusia nyata.

## 1. Ringkasan Eksekutif
- **Jumlah Responden:** 20 responden (simulasi)
- **Instrumen:** 4 Tugas UAT + 10 Item Kuesioner SUS (Skala Likert 1–5)
- **Skor SUS Rata-rata:** **78.50** (Target: $\ge 70$ — **Memenuhi Target**)
- **Task Success Rate Rata-rata:** **93.75%**

---

## 2. Rekapitulasi Task Success Rate (UAT)

| Kode | Tugas UAT | Berhasil (dari 20) | Success Rate |
| :--- | :--- | :---: | :---: |
| T1 | Registrasi akun baru melalui modal *Create Account* | 19 | 95.0% |
| T2 | Menjelajahi katalog & filter *Top Anime* / *Popular* | 20 | 100.0% |
| T3 | Membuka detail anime & memberikan rating | 18 | 90.0% |
| T4 | Menambahkan anime ke *Watchlist* (*Add to my list*) | 18 | 90.0% |
| **Rata-rata** | | **18.75** | **93.75%** |

---

## 3. Data Responden & Skor SUS (20 Responden Dummy)

Rumus perhitungan skor SUS per responden:
$$\text{SUS} = 2.5 \times \left( \sum_{i \in \{1,3,5,7,9\}} (Q_i - 1) + \sum_{j \in \{2,4,6,8,10\}} (5 - Q_j) \right)$$

| ID | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Skor SUS |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| R01 | 4 | 2 | 4 | 1 | 4 | 2 | 4 | 2 | 4 | 2 | 77.5 |
| R02 | 5 | 1 | 5 | 2 | 4 | 1 | 5 | 1 | 4 | 2 | 90.0 |
| R03 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 75.0 |
| R04 | 3 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 3 | 2 | 70.0 |
| R05 | 5 | 2 | 4 | 1 | 5 | 2 | 4 | 1 | 4 | 2 | 85.0 |
| R06 | 4 | 2 | 5 | 2 | 4 | 1 | 4 | 2 | 4 | 2 | 80.0 |
| R07 | 4 | 3 | 4 | 2 | 3 | 2 | 4 | 2 | 4 | 2 | 70.0 |
| R08 | 5 | 1 | 4 | 2 | 4 | 2 | 5 | 1 | 5 | 1 | 87.5 |
| R09 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 75.0 |
| R10 | 4 | 2 | 4 | 1 | 5 | 2 | 4 | 2 | 4 | 2 | 80.0 |
| R11 | 3 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 72.5 |
| R12 | 5 | 2 | 5 | 1 | 4 | 2 | 4 | 1 | 4 | 2 | 85.0 |
| R13 | 4 | 2 | 4 | 2 | 4 | 2 | 5 | 2 | 4 | 2 | 77.5 |
| R14 | 4 | 1 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 1 | 80.0 |
| R15 | 4 | 2 | 3 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 72.5 |
| R16 | 5 | 2 | 4 | 2 | 5 | 1 | 4 | 2 | 4 | 2 | 82.5 |
| R17 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 3 | 2 | 72.5 |
| R18 | 4 | 1 | 5 | 2 | 4 | 2 | 4 | 1 | 4 | 2 | 82.5 |
| R19 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 75.0 |
| R20 | 5 | 2 | 4 | 1 | 4 | 2 | 4 | 2 | 4 | 2 | 80.0 |
| **Rata-rata** | | | | | | | | | | | **78.50** |

---

## 4. Rekapitulasi Kendala (Dummy)
1. **Akses Rute Langsung:** Beberapa pengguna mencoba mengakses `/register` atau `/watchlist` secara langsung, namun fitur tersebut diakses melalui modal/halaman detail.
2. **Penamaan Merek:** Perbedaan nama merek antara header (`Cinename`), modal auth (`Sorai`), dan footer (`Kitsu`) sempat membingungkan sebagian pengguna.
3. **Status Login untuk Watchlist/Rating:** Pengguna yang belum login diarahkan ke modal Sign In saat menekan *Add to my list*, namun pesan pengarahannya dapat dibuat lebih eksplisit.
