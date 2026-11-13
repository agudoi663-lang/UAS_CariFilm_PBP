// src/utils/tmdbAdapter.ts
// Adapter pengubah struktur data mentah TMDB API (baik movie maupun tv) menjadi model seragam ItemTontonan & DetailTontonan.
// Mengapa adapter ini penting: TMDB menggunakan nama properti yang berbeda antara film (title, release_date, runtime, crew Director)
// dan serial TV (name, first_air_date, episode_run_time, created_by). Dengan adapter ini, komponen UI tidak perlu memeriksa tipe objek berulang kali.

import {
  DetailTontonan,
  ItemTontonan,
  Pemeran,
  RawMovieDetail,
  RawMovieItem,
  RawMultiItem,
  RawTvDetail,
  RawTvItem,
} from '@/types/tmdb';
import { pilihJudulLatin } from './latinHelper';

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
 * Mengubah rincian lengkap film (Movie) menjadi DetailTontonan seragam.
 * Menerima parameter opsional fallbackOverviewEn yang diambil jika sinopsis id-ID kosong.
 */
export function adaptasiDetailMovie(
  raw: RawMovieDetail,
  fallbackOverviewEn?: string | null,
  judulEn?: string | null
): DetailTontonan {
  // Ambil sutradara dari crew dengan job === 'Director'
  const sutradaraList = raw.credits?.crew?.filter((kru) => kru.job === 'Director') || [];
  const sutradaraNama = sutradaraList.map((k) => k.name).join(', ') || TEKS_KOSONG;

  // Format durasi film dalam satuan Menit
  const durasiTeks = raw.runtime && raw.runtime > 0 ? `${raw.runtime} Menit` : TEKS_KOSONG;

  // Ambil daftar pemain utama (maksimal 10 pemain pertama)
  const pemain: Pemeran[] = (raw.credits?.cast || [])
    .slice(0, 10)
    .map((aktor) => ({
      id: aktor.id,
      nama: aktor.name || TEKS_KOSONG,
      karakter: aktor.character?.trim() || TEKS_KOSONG,
      fotoPath: getUrlFotoPemeran(aktor.profile_path),
    }));

  const genre = (raw.genres || []).map((g) => ({
    id: g.id,
    nama: g.name || TEKS_KOSONG,
  }));

  const negaraAsal = raw.production_countries?.map((c) => c.name).join(', ') || TEKS_KOSONG;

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
    pemain,
    genre,
    bahasaAsal: raw.original_language?.toUpperCase() || TEKS_KOSONG,
    negaraAsal,
    status: raw.status || TEKS_KOSONG,
  };
}

/**
 * Mengubah rincian lengkap serial televisi (TV) menjadi DetailTontonan seragam.
 * Menerima parameter opsional fallbackOverviewEn dan judulEn.
 */
export function adaptasiDetailTv(
  raw: RawTvDetail,
  fallbackOverviewEn?: string | null,
  judulEn?: string | null
): DetailTontonan {
  // Ambil kreator serial dari created_by
  const kreatorList = raw.created_by || [];
  const kreatorNama = kreatorList.map((k) => k.name).join(', ') || TEKS_KOSONG;

  // Format durasi per episode jika tersedia
  let durasiTeks = TEKS_KOSONG;
  if (raw.episode_run_time && raw.episode_run_time.length > 0 && raw.episode_run_time[0] > 0) {
    durasiTeks = `${raw.episode_run_time[0]} Menit / Episode`;
  }

  // Ambil daftar pemain utama (maksimal 10 pemain pertama)
  const pemain: Pemeran[] = (raw.credits?.cast || [])
    .slice(0, 10)
    .map((aktor) => ({
      id: aktor.id,
      nama: aktor.name || TEKS_KOSONG,
      karakter: aktor.character?.trim() || TEKS_KOSONG,
      fotoPath: getUrlFotoPemeran(aktor.profile_path),
    }));

  const genre = (raw.genres || []).map((g) => ({
    id: g.id,
    nama: g.name || TEKS_KOSONG,
  }));

  // Negara asal dari origin_country atau production_countries
  const negaraList = raw.origin_country || raw.production_countries?.map((c) => c.name) || [];
  const negaraAsal = negaraList.join(', ') || TEKS_KOSONG;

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
    pemain,
    genre,
    bahasaAsal: raw.original_language?.toUpperCase() || TEKS_KOSONG,
    negaraAsal,
    status: raw.status || TEKS_KOSONG,
    jumlahMusim: raw.number_of_seasons,
    jumlahEpisode: raw.number_of_episodes,
  };
}

