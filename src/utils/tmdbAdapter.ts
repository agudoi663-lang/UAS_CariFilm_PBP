// src/utils/tmdbAdapter.ts
// Adapter pengubah struktur data mentah TMDB API (baik movie maupun tv) menjadi model seragam ItemTontonan & DetailTontonan.
// Mengapa adapter ini penting: TMDB menggunakan nama properti yang berbeda antara film (title, release_date, runtime, crew Director)
// dan serial TV (name, first_air_date, episode_run_time, created_by). Dengan adapter ini, komponen UI tidak perlu memeriksa tipe objek berulang kali.

import {
  DetailTontonan,
  ItemTontonan,
  Pemeran,
  Pembuat,
  RawMovieDetail,
  RawMovieItem,
  RawMultiItem,
  RawTvDetail,
  RawTvItem,
} from '@/types/tmdb';
import { formatNamaPeran, pilihJudulLatin, pilihNamaLatin } from './latinHelper';

const TEKS_KOSONG = 'Data belum tersedia';
const URL_POSTER_BASE = 'https://image.tmdb.org/t/p/w500';
const URL_FOTO_PEMERAN_BASE = 'https://image.tmdb.org/t/p/w185';

/**
 * Membentuk URL gambar poster TMDB ukuran w500, atau null jika tidak tersedia.
 */
export function getUrlPoster(posterPath: string | null | undefined): string | null {
  if (!posterPath) return null;
  return `${URL_POSTER_BASE}${posterPath}`;
}

/**
 * Membentuk URL foto profil pemeran TMDB ukuran w185, atau null jika tidak tersedia.
 */
export function getUrlFotoPemeran(fotoPath: string | null | undefined): string | null {
  if (!fotoPath) return null;
  return `${URL_FOTO_PEMERAN_BASE}${fotoPath}`;
}

/**
 * Mengambil 4 digit tahun rilis dari string format 'YYYY-MM-DD'.
 */
function ambilTahunDariTanggal(tanggal?: string): string {
  if (!tanggal || tanggal.length < 4) return TEKS_KOSONG;
  const tahun = tanggal.slice(0, 4);
  return isNaN(Number(tahun)) ? TEKS_KOSONG : tahun;
}

/**
 * Mengubah item mentah Movie TMDB menjadi ItemTontonan seragam.
 * Memanfaatkan pilihJudulLatin untuk memprioritaskan aksara Latin.
 */
export function adaptasiItemMovie(raw: RawMovieItem, judulEn?: string | null): ItemTontonan {
  const judul = pilihJudulLatin(raw.title, judulEn, raw.original_title);
  return {
    id: raw.id,
    jenis: 'movie',
    judul,
    posterPath: getUrlPoster(raw.poster_path),
    tahun: ambilTahunDariTanggal(raw.release_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    popularitas: typeof raw.popularity === 'number' ? raw.popularity : 0,
  };
}

/**
 * Mengubah item mentah TV TMDB menjadi ItemTontonan seragam.
 * Memanfaatkan pilihJudulLatin untuk memprioritaskan aksara Latin.
 */
export function adaptasiItemTv(raw: RawTvItem, judulEn?: string | null): ItemTontonan {
  const judul = pilihJudulLatin(raw.name, judulEn, raw.original_name);
  return {
    id: raw.id,
    jenis: 'tv',
    judul,
    posterPath: getUrlPoster(raw.poster_path),
    tahun: ambilTahunDariTanggal(raw.first_air_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    popularitas: typeof raw.popularity === 'number' ? raw.popularity : 0,
  };
}

/**
 * Mengubah item hasil Multi-Search TMDB menjadi ItemTontonan seragam.
 * Hanya memproses item dengan media_type 'movie' atau 'tv'. Mengembalikan null jika person atau tidak valid.
 */
export function adaptasiItemMulti(raw: RawMultiItem, judulEn?: string | null): ItemTontonan | null {
  if (raw.media_type === 'movie') {
    const judul = pilihJudulLatin(raw.title, judulEn, raw.original_title);
    return {
      id: raw.id,
      jenis: 'movie',
      judul,
      posterPath: getUrlPoster(raw.poster_path),
      tahun: ambilTahunDariTanggal(raw.release_date),
      rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
      popularitas: typeof raw.popularity === 'number' ? raw.popularity : 0,
    };
  }

  if (raw.media_type === 'tv') {
    const judul = pilihJudulLatin(raw.name, judulEn, raw.original_name);
    return {
      id: raw.id,
      jenis: 'tv',
      judul,
      posterPath: getUrlPoster(raw.poster_path),
      tahun: ambilTahunDariTanggal(raw.first_air_date),
      rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
      popularitas: typeof raw.popularity === 'number' ? raw.popularity : 0,
    };
  }

  // Mengabaikan person atau tipe lain di luar movie/tv
  return null;
}

/**
 * Menentukan teks sinopsis dan label catatan bahasa.
 * Mengapa logika ini diletakkan di adapter:
 * TMDB sering kali belum menyediakan sinopsis dalam Bahasa Indonesia (id-ID) untuk judul tertentu.
 * Jika sinopsis id-ID kosong, adapter akan menggunakan sinopsis cadangan Bahasa Inggris (en-US)
 * dan menyematkan label catatan "(Sinopsis dalam bahasa Inggris)" agar pengguna mendapatkan informasi yang jelas.
 * Teks "Data belum tersedia" hanya akan ditampilkan jika sinopsis di kedua bahasa tersebut benar-benar kosong.
 */
function tentukanSinopsis(
  overviewId?: string | null,
  overviewEn?: string | null
): { sinopsis: string; catatanSinopsis: string | null } {
  if (overviewId && overviewId.trim() !== '') {
    return {
      sinopsis: overviewId.trim(),
      catatanSinopsis: null,
    };
  }

  if (overviewEn && overviewEn.trim() !== '') {
    return {
      sinopsis: overviewEn.trim(),
      catatanSinopsis: '(Sinopsis dalam bahasa Inggris)',
    };
  }

  return {
    sinopsis: TEKS_KOSONG,
    catatanSinopsis: null,
  };
}

/**
 * Pemetaan kode bahasa umum ke nama Bahasa Indonesia.
 * Menjamin penerjemahan konsisten seperti ZH -> 'Mandarin', EN -> 'Inggris', dll.
 */
const PETA_BAHASA_ID: Record<string, string> = {
  zh: 'Mandarin',
  en: 'Inggris',
  id: 'Indonesia',
  ja: 'Jepang',
  ko: 'Korea',
  es: 'Spanyol',
  fr: 'Prancis',
  de: 'Jerman',
  it: 'Italia',
  ru: 'Rusia',
  hi: 'Hindi',
  th: 'Thailand',
  vi: 'Vietnam',
  tl: 'Filipina',
  ar: 'Arab',
  pt: 'Portugis',
  nl: 'Belanda',
  tr: 'Turki',
  pl: 'Polandia',
  sv: 'Swedia',
};

/**
 * Pemetaan kode negara ISO-3166-1 ke nama Bahasa Indonesia.
 */
const PETA_NEGARA_ID: Record<string, string> = {
  CN: 'Tiongkok',
  ID: 'Indonesia',
  EN: 'Inggris',
  US: 'Amerika Serikat',
  GB: 'Inggris Raya',
  JP: 'Jepang',
  KR: 'Korea Selatan',
  IN: 'India',
  TH: 'Thailand',
  TW: 'Taiwan',
  HK: 'Hong Kong',
  FR: 'Prancis',
  DE: 'Jerman',
  ES: 'Spanyol',
  IT: 'Italia',
  RU: 'Rusia',
  AU: 'Australia',
  CA: 'Kanada',
  BR: 'Brasil',
  MX: 'Meksiko',
  SG: 'Singapura',
  MY: 'Malaysia',
  PH: 'Filipina',
};

/**
 * Mengubah kode bahasa asal menjadi nama lengkap Bahasa Indonesia.
 * Memprioritaskan tabel pemetaan khusus dan menggunakan Intl.DisplayNames bila didukung.
 */
export function formatBahasaAsal(kode?: string | null): string {
  if (!kode || kode.trim() === '') return TEKS_KOSONG;
  const kodeLower = kode.trim().toLowerCase();

  // 1. Cek tabel pemetaan khusus terlebih dahulu (mis. ZH -> 'Mandarin')
  if (PETA_BAHASA_ID[kodeLower]) {
    return PETA_BAHASA_ID[kodeLower];
  }

  // 2. Gunakan Intl.DisplayNames bila didukung
  try {
    if (typeof Intl !== 'undefined' && Intl.DisplayNames) {
      const dn = new Intl.DisplayNames(['id'], { type: 'language' });
      const nama = dn.of(kodeLower);
      if (nama && nama.trim() !== '' && nama.toLowerCase() !== kodeLower) {
        return nama.charAt(0).toUpperCase() + nama.slice(1);
      }
    }
  } catch {
    // Lewati jika Intl tidak didukung
  }

  return kode.trim().toUpperCase();
}

/**
 * Mengubah kode atau objek negara asal menjadi nama negara lengkap dalam Bahasa Indonesia.
 */
export function formatNegaraAsal(
  daftarNegara?: { iso_3166_1?: string; name?: string }[] | string[] | null
): string {
  if (!daftarNegara || daftarNegara.length === 0) return TEKS_KOSONG;

  const hasilList: string[] = [];

  for (const item of daftarNegara) {
    let kode = '';
    let namaAsal = '';

    if (typeof item === 'string') {
      kode = item.trim().toUpperCase();
      namaAsal = item.trim();
    } else if (item && typeof item === 'object') {
      kode = item.iso_3166_1?.trim().toUpperCase() || '';
      namaAsal = item.name?.trim() || '';
    }

    if (!kode && !namaAsal) continue;

    // 1. Cek tabel pemetaan khusus
    if (kode && PETA_NEGARA_ID[kode]) {
      hasilList.push(PETA_NEGARA_ID[kode]);
      continue;
    }

    // 2. Coba Intl.DisplayNames
    let namaDariIntl = '';
    if (kode) {
      try {
        if (typeof Intl !== 'undefined' && Intl.DisplayNames) {
          const dn = new Intl.DisplayNames(['id'], { type: 'region' });
          const res = dn.of(kode);
          if (res && res.trim() !== '' && res.toUpperCase() !== kode) {
            namaDariIntl = res.trim();
          }
        }
      } catch {
        // Lewati jika tidak didukung
      }
    }

    if (namaDariIntl) {
      hasilList.push(namaDariIntl);
    } else if (namaAsal) {
      hasilList.push(namaAsal);
    } else if (kode) {
      hasilList.push(kode);
    }
  }

  return hasilList.length > 0 ? hasilList.join(', ') : TEKS_KOSONG;
}

/**
 * Menerjemahkan status rilis TMDB ke dalam istilah Bahasa Indonesia yang lazim.
 * - Returning Series -> "Masih Tayang"
 * - Ended -> "Sudah Tamat"
 * - Canceled -> "Dibatalkan"
 * - Released -> "Sudah Rilis"
 * - Planned / In Production / Post Production -> "Dalam Produksi"
 * - Rumored -> "Rumor"
 * - Status lain ditampilkan apa adanya.
 */
export function formatStatusRilis(status?: string | null): string {
  if (!status || status.trim() === '') return TEKS_KOSONG;
  const statusTrim = status.trim();
  const statusLower = statusTrim.toLowerCase();

  switch (statusLower) {
    case 'returning series':
      return 'Masih Tayang';
    case 'ended':
      return 'Sudah Tamat';
    case 'canceled':
    case 'cancelled':
      return 'Dibatalkan';
    case 'released':
      return 'Sudah Rilis';
    case 'planned':
    case 'in production':
    case 'post production':
      return 'Dalam Produksi';
    case 'rumored':
      return 'Rumor';
    default:
      return statusTrim;
  }
}

/**
 * Mengubah rincian lengkap film (Movie) menjadi DetailTontonan seragam.
 * Menerima parameter opsional fallbackOverviewEn, judulEn, dan cacheMap alias Latin person.
 */
export function adaptasiDetailMovie(
  raw: RawMovieDetail,
  fallbackOverviewEn?: string | null,
  judulEn?: string | null,
  cacheMap?: Map<number, string>
): DetailTontonan {
  // Ambil sutradara dari crew dengan job === 'Director', hapus duplikasi berdasarkan ID
  const sutradaraRaw = raw.credits?.crew?.filter((kru) => kru.job === 'Director') || [];
  const pembuatList: Pembuat[] = [];
  const idSutradaraSet = new Set<number>();

  for (const kru of sutradaraRaw) {
    if (!idSutradaraSet.has(kru.id)) {
      idSutradaraSet.add(kru.id);
      const namaLatin = pilihNamaLatin(kru.name, kru.id, raw.original_language, cacheMap);
      pembuatList.push({ id: kru.id, nama: namaLatin });
    }
  }

  const sutradaraNama = pembuatList.map((p) => p.nama).join(', ') || TEKS_KOSONG;

  // Format durasi film dalam satuan Menit
  const durasiTeks = raw.runtime && raw.runtime > 0 ? `${raw.runtime} Menit` : TEKS_KOSONG;

  // Ambil daftar pemain utama: hapus duplikat jika nama dan peran yang sama muncul lebih dari satu kali
  const pemainUnik: Pemeran[] = [];
  const kunciPemainSet = new Set<string>();

  for (const aktor of (raw.credits?.cast || [])) {
    const namaLatin = pilihNamaLatin(aktor.name, aktor.id, raw.original_language, cacheMap);
    const peranLatin = formatNamaPeran(aktor.character);
    const kunci = `${namaLatin.toLowerCase()}_${peranLatin.toLowerCase()}`;

    if (!kunciPemainSet.has(kunci)) {
      kunciPemainSet.add(kunci);
      pemainUnik.push({
        id: aktor.id,
        nama: namaLatin,
        karakter: peranLatin,
        fotoPath: getUrlFotoPemeran(aktor.profile_path),
      });
    }
  }

  // Maksimal 12 pemain pertama yang ditampilkan
  const pemain = pemainUnik.slice(0, 12);

  const genre = (raw.genres || []).map((g) => ({
    id: g.id,
    nama: g.name || TEKS_KOSONG,
  }));

  const negaraAsal = formatNegaraAsal(raw.production_countries);
  const bahasaAsal = formatBahasaAsal(raw.original_language);
  const status = formatStatusRilis(raw.status);

  // Tentukan sinopsis utama dan catatan bahasa
  const { sinopsis, catatanSinopsis } = tentukanSinopsis(raw.overview, fallbackOverviewEn);

  // Tentukan judul Latin berdasarkan prioritas
  const judul = pilihJudulLatin(raw.title, judulEn, raw.original_title);

  return {
    id: raw.id,
    jenis: 'movie',
    judul,
    judulAsli: raw.original_title?.trim() || null,
    posterPath: getUrlPoster(raw.poster_path),
    tahun: ambilTahunDariTanggal(raw.release_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    sinopsis,
    catatanSinopsis,
    durasi: durasiTeks,
    sutradaraAtauKreator: sutradaraNama,
    tipePembuat: 'Sutradara',
    pembuatList,
    pemain,
    genre,
    bahasaAsal,
    negaraAsal,
    status,
  };
}

/**
 * Mengubah rincian lengkap serial televisi (TV) menjadi DetailTontonan seragam.
 * Menerima parameter opsional fallbackOverviewEn, judulEn, dan cacheMap alias Latin person.
 */
export function adaptasiDetailTv(
  raw: RawTvDetail,
  fallbackOverviewEn?: string | null,
  judulEn?: string | null,
  cacheMap?: Map<number, string>
): DetailTontonan {
  // Ambil kreator serial dari created_by, hapus duplikasi berdasarkan ID
  const kreatorRaw = raw.created_by || [];
  const pembuatList: Pembuat[] = [];
  const idKreatorSet = new Set<number>();

  for (const k of kreatorRaw) {
    if (!idKreatorSet.has(k.id)) {
      idKreatorSet.add(k.id);
      const namaLatin = pilihNamaLatin(k.name, k.id, raw.original_language, cacheMap);
      pembuatList.push({ id: k.id, nama: namaLatin });
    }
  }

  const kreatorNama = pembuatList.map((p) => p.nama).join(', ') || TEKS_KOSONG;

  // Format durasi per episode jika tersedia
  let durasiTeks = TEKS_KOSONG;
  if (raw.episode_run_time && raw.episode_run_time.length > 0 && raw.episode_run_time[0] > 0) {
    durasiTeks = `${raw.episode_run_time[0]} Menit / Episode`;
  }

  // Ambil daftar pemain utama: hapus duplikat jika nama dan peran yang sama muncul lebih dari satu kali
  const pemainUnik: Pemeran[] = [];
  const kunciPemainSet = new Set<string>();

  for (const aktor of (raw.credits?.cast || [])) {
    const namaLatin = pilihNamaLatin(aktor.name, aktor.id, raw.original_language, cacheMap);
    const peranLatin = formatNamaPeran(aktor.character);
    const kunci = `${namaLatin.toLowerCase()}_${peranLatin.toLowerCase()}`;

    if (!kunciPemainSet.has(kunci)) {
      kunciPemainSet.add(kunci);
      pemainUnik.push({
        id: aktor.id,
        nama: namaLatin,
        karakter: peranLatin,
        fotoPath: getUrlFotoPemeran(aktor.profile_path),
      });
    }
  }

  // Maksimal 12 pemain pertama yang ditampilkan
  const pemain = pemainUnik.slice(0, 12);

  const genre = (raw.genres || []).map((g) => ({
    id: g.id,
    nama: g.name || TEKS_KOSONG,
  }));

  // Negara asal dari origin_country atau production_countries
  const negaraDaftar =
    raw.origin_country && raw.origin_country.length > 0
      ? raw.origin_country
      : raw.production_countries;
  const negaraAsal = formatNegaraAsal(negaraDaftar);
  const bahasaAsal = formatBahasaAsal(raw.original_language);
  const status = formatStatusRilis(raw.status);

  // Tentukan sinopsis utama dan catatan bahasa
  const { sinopsis, catatanSinopsis } = tentukanSinopsis(raw.overview, fallbackOverviewEn);

  // Tentukan judul Latin berdasarkan prioritas
  const judul = pilihJudulLatin(raw.name, judulEn, raw.original_name);

  return {
    id: raw.id,
    jenis: 'tv',
    judul,
    judulAsli: raw.original_name?.trim() || null,
    posterPath: getUrlPoster(raw.poster_path),
    tahun: ambilTahunDariTanggal(raw.first_air_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    sinopsis,
    catatanSinopsis,
    durasi: durasiTeks,
    sutradaraAtauKreator: kreatorNama,
    tipePembuat: 'Kreator',
    pembuatList,
    pemain,
    genre,
    bahasaAsal,
    negaraAsal,
    status,
    jumlahMusim: raw.number_of_seasons,
    jumlahEpisode: raw.number_of_episodes,
  };
}

