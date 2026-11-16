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

/**
 * Mengekstrak segmen huruf Latin dari teks campuran (contoh: "唐泽宗 Zezong Tang" -> "Zezong Tang").
 * Mengabaikan angka dan simbol yang bukan bagian dari nama.
 */
export function ekstrakBagianLatin(teks?: string | null): string | null {
  if (!teks || teks.trim() === '') return null;

  // Ambil huruf Latin beserta spasi, tanda hubung (-), titik (.), dan apostrof (')
  const latinHanya = teks
    .replace(/[^\p{Script=Latin}\s.'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Validasi: pastikan memiliki minimal 2 huruf alfabetis Latin agar bukan potongan simbol acak
  const hurufLatin = latinHanya.match(/\p{Script=Latin}/gu) || [];
  if (hurufLatin.length >= 2) {
    return latinHanya;
  }

  return null;
}

/**
 * Memilih nama orang (kreator, sutradara, pemain) beraksara Latin dengan urutan prioritas:
 * 1. Bila nama sudah beraksara Latin murni, gunakan apa adanya.
 *    Bila nama campuran seperti "唐泽宗 Zezong Tang", ambil bagian Latinnya saja ("Zezong Tang").
 * 2. Romanisasi:
 *    - Mandarin (Hanzi): pinyin tanpa tanda nada, kapital di tiap kata, urutan marga dahulu (contoh "吴凡" -> "Wu Fan").
 *    - Korea (Hangul): romaja per suku kata (contoh "김민수" -> "Kim Min Su").
 *    - Jepang (Kana): romaji via wanakana.
 * 3. Bila masih beraksara non-Latin (misalnya Kanji Jepang pada anime), gunakan alias dari cache bila sudah tersedia.
 * 4. Fallback ke nama asli bila semua langkah di atas belum berhasil.
 */
export function pilihNamaLatin(
  nama?: string | null,
  idPerson?: number,
  bahasaAsal?: string,
  cacheMap?: Map<number, string>
): string {
  if (!nama || nama.trim() === '') return 'Data belum tersedia';
  const namaTrim = nama.trim();

  // PRIORITAS 3 (Cek Cache): Bila alias Latin sudah pernah didapatkan dari /person/{id}
  if (idPerson && cacheMap && cacheMap.has(idPerson)) {
    const aliasCached = cacheMap.get(idPerson);
    if (aliasCached && apakahAksaraLatin(aliasCached)) {
      return aliasCached;
    }
  }

  // PRIORITAS 1: Cek apakah nama sudah beraksara Latin murni
  const hurufNonLatin = namaTrim.match(/[^\p{Script=Latin}\s.'\-,/()&0-9]/gu) || [];
  if (hurufNonLatin.length === 0 && apakahAksaraLatin(namaTrim)) {
    return namaTrim;
  }

  // Nama campuran (seperti "唐泽宗 Zezong Tang"): ambil bagian Latinnya saja
  const bagianLatin = ekstrakBagianLatin(namaTrim);
  if (bagianLatin) {
    return bagianLatin;
  }

  // PRIORITAS 2: Romanisasi aksara non-Latin
  // 2a. Korea (Hangul) -> Romaja per suku kata
  if (/\p{Script=Hangul}/u.test(namaTrim)) {
    try {
      const suku = namaTrim
        .split('')
        .map((char) => {
          if (/\p{Script=Hangul}/u.test(char)) {
            const rom = hangulRomanization.convert(char);
            return rom.charAt(0).toUpperCase() + rom.slice(1);
          }
          return char;
        })
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      const kataList = suku.split(' ');
      if (kataList[0] === 'Gim') kataList[0] = 'Kim'; // Penyesuaian marga umum Korea
      const hasilKorea = kataList.join(' ');
      if (apakahAksaraLatin(hasilKorea)) {
        return hasilKorea;
      }
    } catch {
      // Lanjut ke opsi berikutnya bila gagal
    }
  }

  // 2b. Jepang Kana (Hiragana / Katakana) -> Romaji
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(namaTrim)) {
    try {
      const rom = wanakana.toRomaji(namaTrim);
      if (!/\p{Script=Han}/u.test(rom) && apakahAksaraLatin(rom)) {
        return kapitalisasiTiapKata(rom);
      }
    } catch {
      // Lanjut ke opsi berikutnya bila gagal
    }
  }

  // 2c. Mandarin (Hanzi) -> Pinyin tanpa tanda nada
  // Jika bahasa asal adalah Jepang (ja), jangan dipaksakan ke Pinyin Mandarin karena merupakan nama Jepang beraksara Kanji
  if (/\p{Script=Han}/u.test(namaTrim) && bahasaAsal !== 'ja') {
    try {
      const hasilPinyin = pinyin(namaTrim, { toneType: 'none', nonZh: 'consecutive' });
      if (apakahAksaraLatin(hasilPinyin)) {
        return kapitalisasiTiapKata(hasilPinyin);
      }
    } catch {
      // Lanjut ke opsi berikutnya bila gagal
    }
  }

  // PRIORITAS 4: Fallback ke nama asli bila seluruh proses romanisasi gagal
  return namaTrim;
}

/**
 * Memformat nama peran / karakter (character) pemeran film atau serial.
 * - Jika peran hanya "(voice)" atau "voice", tampilkan sebagai "Pengisi Suara".
 * - Jika mengandung "(voice)", ubah teks voice menjadi "(Pengisi Suara)".
 * - Jika nama karakter beraksara non-Latin, romanisasikan dengan aturan yang sama (tanpa pemanggilan API).
 */
export function formatNamaPeran(peran?: string | null): string {
  if (!peran || peran.trim() === '') return 'Data belum tersedia';
  const peranTrim = peran.trim();

  // Kasus peran khusus: hanya voice
  if (/^\(?voice\)?$/i.test(peranTrim)) {
    return 'Pengisi Suara';
  }

  // Cek apakah ada penanda voice
  const adaVoice = /\s*\(?\bvoice\b\)?/i.test(peranTrim);
  const teksTanpaVoice = peranTrim.replace(/\s*\(?\bvoice\b\)?/gi, '').trim();

  // Romanisasi nama karakter bila non-Latin
  let karakterLatin = teksTanpaVoice;
  if (/[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(teksTanpaVoice)) {
    // 1. Korea
    if (/\p{Script=Hangul}/u.test(teksTanpaVoice)) {
      try {
        const suku = teksTanpaVoice
          .split('')
          .map((char) => {
            if (/\p{Script=Hangul}/u.test(char)) {
              const rom = hangulRomanization.convert(char);
              return rom.charAt(0).toUpperCase() + rom.slice(1);
            }
            return char;
          })
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        karakterLatin = suku;
      } catch {}
    } else if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(teksTanpaVoice)) {
      // 2. Kana Jepang
      try {
        const rom = wanakana.toRomaji(teksTanpaVoice);
        if (!/\p{Script=Han}/u.test(rom)) {
          karakterLatin = kapitalisasiTiapKata(rom);
        }
      } catch {}
    } else if (/\p{Script=Han}/u.test(teksTanpaVoice)) {
      // 3. Hanzi / Kanji
      try {
        const hasilPinyin = pinyin(teksTanpaVoice, { toneType: 'none', nonZh: 'consecutive' });
        karakterLatin = kapitalisasiTiapKata(hasilPinyin);
      } catch {}
    }
  }

  if (adaVoice) {
    return karakterLatin ? `${karakterLatin} (Pengisi Suara)` : 'Pengisi Suara';
  }

  return karakterLatin || 'Data belum tersedia';
}

