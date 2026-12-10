# Laporan Eksekusi Pengujian Fitur Rating (`TC-RAT-03` s.d. `TC-RAT-09`)

**Tanggal Eksekusi:** 2026-12-09  
**Lingkungan:** Next.js lokal (`http://localhost:3000`), pengujian fungsi TypeScript via Node/`jiti`, dan verifikasi RLS Supabase anonim.

## Ringkasan Hasil

| ID Uji | Skenario | Input | Hasil yang Diharapkan | Hasil Aktual (Teramati) | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-RAT-03** | Skor di bawah batas | `0` | Ditolak dengan pesan `"Skor harus bilangan bulat 1 sampai 10"`; data tidak tersimpan. | UI hanya menyediakan dropdown `1`–`10` (tidak ada input bebas). Di kode tidak ada validator skor dengan pesan tersebut (`src/lib/validators.ts`); `setLocalUserRating` menyimpan `0` ke `localStorage`, sedangkan DB hanya menolak via `CHECK (score >= 1 AND score <= 10)` tanpa pesan UI. | **FAIL** |
| **TC-RAT-04** | Skor di atas batas | `11` | Ditolak dengan pesan yang sama; data tidak tersimpan. | UI hanya menyediakan dropdown `1`–`10`. Di kode tidak ada validator skor dengan pesan tersebut; `setLocalUserRating` menyimpan `11` ke `localStorage`, dan error constraint DB ditangani diam-diam di `useAnimeListActions.ts`. | **FAIL** |
| **TC-RAT-05** | Skor desimal | `7,5` (`7.5`) | Ditolak dengan pesan yang sama; data tidak tersimpan. | UI hanya menyediakan pilihan bilangan bulat `1`–`10`. Pada uji fungsi, `setLocalUserRating` menyimpan `7.5` ke `localStorage` dan kolom `INTEGER` DB menolaknya tanpa pesan UI `"Skor harus bilangan bulat 1 sampai 10"`. | **FAIL** |
| **TC-RAT-06** | Skor kosong | `(kosong)` / `null` | Ditolak dengan pesan `"Skor wajib diisi"`. | Rating bersifat opsional; `null` digunakan untuk fitur *"Hapus Rating Saya"* (`updateAnimeScore(..., null)` berhasil dan menampilkan toast `"Rating dihapus"`). | **FAIL** |
| **TC-RAT-07** | Rating ulang pada judul yang sama | `7`, lalu `9` | Skor lama diperbarui menjadi `9`; hanya ada 1 data per pengguna per judul. | `schema.sql` memiliki `UNIQUE(user_id, mal_id)`; `updateAnimeScore` mengeksekusi `UPDATE` per `(user_id, mal_id)` dan `setLocalUserRating` menimpa key `malId`. Uji fungsi menghasilkan 1 record dengan skor akhir `9`. *(Uji UI dengan login akun riil belum dilakukan).* | **PASS** *(via kode & simulasi DB)* |
| **TC-RAT-08** | Pengguna belum login memberi rating | `8` tanpa login | Diarahkan ke halaman login; skor tidak tersimpan. | Di browser (`/anime/5114`), kontrol rating disembunyikan saat belum login dan klik *"Add to my list"* membuka **modal Sign In** (bukan redirect ke URL `/login`; `/my-list` redirect ke `/`). Uji insert langsung ke Supabase tanpa sesi ditolak RLS (`code: 42501`). | **PASS (Partial)** *(Modal, bukan halaman `/login`)* |
| **TC-RAT-09** | Perhitungan rata-rata | Pengguna A: `8`; Pengguna B: `9` | Rata-rata yang tampil adalah `8,5`. | `calculateRealtimeRating` memakai **Bayesian weighted average** (`PRIOR_WEIGHT = 20`, fallback `baseScore = 7.0`), sehingga `[8, 9]` menghasilkan **`7.14`** (bukan `8.5`). Pada halaman `/anime/5114` dengan skor Jikan `9.11`, Hero Banner menampilkan `9.10 /10` sedangkan Sidebar menampilkan `9.11 / 10`. | **FAIL** |

---

## Temuan Utama & Akar Masalah di Kode Sumber
1. **Tidak ada validator skor di `src/lib/validators.ts`:** Dropdown UI (`AnimeHeroBanner.tsx` & `ListCard.tsx`) membatasi pilihan `1`–`10`, tetapi fungsi backend/hook (`useAnimeListActions.ts`, `realtime-rating.ts`) tidak memvalidasi input di luar `1`–`10` atau desimal dan tidak mengembalikan pesan `"Skor harus bilangan bulat 1 sampai 10"` maupun `"Skor wajib diisi"`.
2. **Error database ditangani diam-diam (`silent catch`):** Di `src/hooks/useAnimeListActions.ts` (baris 117–120), kegagalan `updateAnimeScore` hanya melakukan rollback state lokal tanpa `toast.error` ke pengguna.
3. **Alur login menggunakan modal, bukan rute `/login`:** `AuthContext` dan `AnimeDetailPage` memanggil `setOpenModal("login")` karena halaman `/login` tidak ada (`404`).
4. **Rumus perhitungan skor menampilkan rata-rata berbobot Bayesian, bukan rata-rata aritmetika:** `calculateRealtimeRating` (`src/lib/rating/realtime-rating.ts`) membobotkan skor komunitas dengan `baseScore * 20`, serta terdapat ketidaksinkronan antara `AnimeHeroBanner.tsx` (`displayScore`) dan `AnimeInfoSidebar.tsx` (`anime.score` saat `!hasUserRated`).
