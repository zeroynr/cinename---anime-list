// Fungsi validasi bersama untuk frontend dan backend
// Setiap fungsi mengembalikan null jika valid, atau string pesan error jika tidak valid

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;

export function validateUsername(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Nama pengguna wajib diisi";
  if (trimmed.length < 3) return "Nama pengguna minimal 3 karakter";
  if (trimmed.length > 20) return "Nama pengguna maksimal 20 karakter";
  if (!USERNAME_REGEX.test(trimmed))
    return "Nama pengguna hanya boleh berisi huruf, angka, dan garis bawah";
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Email wajib diisi";
  if (trimmed.includes(" ")) return "Masukkan alamat email yang valid";
  if (trimmed.length > 254) return "Masukkan alamat email yang valid";
  if (!EMAIL_REGEX.test(trimmed)) return "Masukkan alamat email yang valid";
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return "Kata sandi wajib diisi";
  if (value.length < 8) return "Kata sandi minimal 8 karakter";
  if (value.length > 64) return "Kata sandi maksimal 64 karakter";
  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value))
    return "Kata sandi harus mengandung minimal satu huruf besar, satu huruf kecil, dan satu angka";
  return null;
}

export function validateConfirmPassword(
  password: string,
  confirm: string,
): string | null {
  if (!confirm) return "Harap konfirmasi kata sandi kamu";
  if (password !== confirm) return "Kata sandi tidak cocok";
  return null;
}

export function validateSearch(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Masukkan kata kunci pencarian";
  if (trimmed.length < 3) return "Masukkan minimal 3 karakter";
  return null;
  // Maksimal 100 karakter sudah dibatasi oleh maxLength pada input
}

const AVATAR_VALID_TYPES = ["image/jpeg", "image/png", "image/webp"];
const AVATAR_MAX_SIZE = 2 * 1024 * 1024; // 2MB

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_VALID_TYPES.includes(file.type))
    return "Hanya gambar berformat JPG, PNG, atau WebP yang diperbolehkan";
  if (file.size > AVATAR_MAX_SIZE) return "Ukuran gambar maksimal 2MB";
  return null;
}
