// src/utils/latinHelper.ts
// Modul pembantu untuk memastikan semua judul tontonan tampil dalam huruf Latin (ABC).
// Mengapa fungsi ini penting: TMDB sering mengembalikan judul dalam aksara asli (Hangul, Hanzi, Kana, dll)
// ketika terjemahan Bahasa Indonesia (language=id-ID) tidak tersedia.
// Modul ini menyaring dan meromanisasi judul sesuai urutan prioritas yang telah ditentukan.

import { pinyin } from 'pinyin-pro';
import * as hangulRomanization from 'hangul-romanization';
import * as wanakana from 'wanakana';

/**
 * Memeriksa apakah sebuah string didominasi oleh aksara Latin (huruf ABC).
 * Mengabaikan angka, spasi, dan simbol tanda baca dalam perhitungan rasio.
 */
export function apakahAksaraLatin(teks?: string | null): boolean {
  if (!teks || teks.trim() === '') return false;

  const teksBersih = teks.trim();

  // Hitung jumlah huruf Latin (Unicode Script=Latin)
  const hurufLatin = teksBersih.match(/\p{Script=Latin}/gu) || [];

  // Hitung seluruh huruf Unicode (\p{L})
  const semuaHuruf = teksBersih.match(/\p{L}/gu) || [];

  // Jika teks tidak mengandung huruf alfabetis (misalnya angka tahun seperti "1917" atau "2012"),
  // maka teks tersebut aman ditampilkan sebagai judul Latin.
  if (semuaHuruf.length === 0) return true;

  // Syarat: minimal 60% dari seluruh huruf harus beraksara Latin
  const rasioLatin = hurufLatin.length / semuaHuruf.length;
  return rasioLatin >= 0.6;
}

/**
 * Mengubah huruf awal setiap kata menjadi huruf kapital untuk estetika judul.
 */
function kapitalisasiTiapKata(teks: string): string {
  return teks
    .split(' ')
    .filter(Boolean)
    .map((kata) => kata.charAt(0).toUpperCase() + kata.slice(1))
    .join(' ');
}

/**
 * Memilih judul tontonan beraksara Latin dengan urutan prioritas:
 * 1. Judul id-ID bila beraksara Latin (bukan aksara non-Latin).
 * 2. Judul bahasa Inggris (en-US) bila beraksara Latin.
 * 3. Romanisasi dari judul asli (original_title / original_name):
 *    - Bahasa Korea (Hangul) memakai hangul-romanization.
 *    - Bahasa Jepang (Kana) memakai wanakana (dilewati bila mengandung Kanji yang tak dapat diproses).
 *    - Bahasa Mandarin (Hanzi) memakai pinyin-pro tanpa tanda nada.
 * 4. Judul asli bila semua tahap di atas gagal.
 */
export function pilihJudulLatin(
  judulId?: string | null,
  judulEn?: string | null,
  judulAsli?: string | null
): string {
  // PRIORITAS 1: Judul id-ID jika beraksara Latin
  if (judulId && apakahAksaraLatin(judulId)) {
    return judulId.trim();
  }

  // PRIORITAS 2: Judul bahasa Inggris (en-US) jika beraksara Latin
  if (judulEn && apakahAksaraLatin(judulEn)) {
    return judulEn.trim();
  }

  // PRIORITAS 3: Romanisasi judul asli berdasarkan sistem aksara
  if (judulAsli && judulAsli.trim() !== '') {
    const asli = judulAsli.trim();

    // 3a. Aksara Korea (Hangul)
    if (/\p{Script=Hangul}/u.test(asli)) {
      try {
        const hasilRomanisasi = hangulRomanization.convert(asli);
        if (apakahAksaraLatin(hasilRomanisasi)) {
          return kapitalisasiTiapKata(hasilRomanisasi);
        }
      } catch {
        // Lanjut ke opsi berikutnya jika gagal
      }
    }

    // 3b. Aksara Jepang Kana (Hiragana / Katakana)
    if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(asli)) {
      try {
        const hasilRomanisasi = wanakana.toRomaji(asli);
        // Lewati jika masih mengandung karakter Kanji (Han) yang tidak dapat diterjemahkan
        if (!/\p{Script=Han}/u.test(hasilRomanisasi) && apakahAksaraLatin(hasilRomanisasi)) {
          return kapitalisasiTiapKata(hasilRomanisasi);
        }
      } catch {
        // Lanjut ke opsi berikutnya jika gagal
      }
    }

    // 3c. Aksara Mandarin (Hanzi)
    if (/\p{Script=Han}/u.test(asli)) {
      try {
        const hasilPinyin = pinyin(asli, { toneType: 'none', nonZh: 'consecutive' });
        if (apakahAksaraLatin(hasilPinyin)) {
          return kapitalisasiTiapKata(hasilPinyin);
        }
      } catch {
        // Lanjut ke opsi berikutnya jika gagal
      }
    }
  }

  // PRIORITAS 4: Fallback ke judul asli atau judul yang tersedia bila seluruh proses gagal
  return judulAsli?.trim() || judulEn?.trim() || judulId?.trim() || 'Data belum tersedia';
}

