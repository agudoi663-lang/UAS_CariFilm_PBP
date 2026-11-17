// src/types/tmdb.ts
// Definisi kontrak data TypeScript untuk TMDB API, model seragam aplikasi CariFilm, dan parameter filter.
// Seluruh model menggunakan tipe data yang ketat tanpa tipe any.

/**
 * Pembeda jenis tontonan antara Film Layar Lebar ('movie') dan Serial Televisi ('tv').
 * Wajib selalu ada di setiap item untuk mencegah tabrakan ID TMDB.
 */
export type JenisTontonan = 'movie' | 'tv';

/**
 * Pilihan tab kategori tontonan di halaman Beranda.
 */
export type KategoriTab = 'semua' | 'film' | 'anime' | 'donghua' | 'drakor';

/**
 * Pilihan pengurutan di halaman eksplorasi genre.
 */
export type UrutanFilter = 'a-z' | 'z-a' | 'tahun';

/**
 * Model tontonan seragam untuk tampilan kartu, grid, hasil pencarian, dan daftar favorit.
 */
export interface ItemTontonan {
  id: number;
  jenis: JenisTontonan;
  judul: string;
  posterPath: string | null;
  tahun: string;
  rating: number;
  popularitas?: number;
}

/**
 * Model pemeran film atau serial untuk daftar pemain utama di halaman detail.
 */
export interface Pemeran {
  id: number;
  nama: string;
  karakter: string;
  fotoPath: string | null;
}

/**
 * Model genre tontonan.
 */
export interface Genre {
  id: number;
  nama: string;
}

/**
 * Model sutradara atau kreator tontonan beserta ID orang untuk keperluan resolusi nama Latin.
 */
export interface Pembuat {
  id: number;
  nama: string;
}

/**
 * Model rincian lengkap untuk halaman detail (/detail/:jenis/:id).
 */
export interface DetailTontonan extends ItemTontonan {
  judulAsli?: string | null;
  sinopsis: string;
  catatanSinopsis?: string | null;
  durasi: string;
  sutradaraAtauKreator: string;
  tipePembuat: string; // 'Kreator' | 'Sutradara' | 'Penulis Asli' | 'Penulis' | 'Produser Eksekutif' | 'Studio' | 'Jaringan'
  pembuatList?: Pembuat[];
  pemain: Pemeran[];
  genre: Genre[];
  bahasaAsal: string;
  negaraAsal: string;
  status: string;
  jumlahMusim?: number;
  jumlahEpisode?: number;
}

// ==========================================
// KONTRAK DATA MENTAH DARI TMDB API v3
// ==========================================

export interface RawMovieItem {
  id: number;
  title: string;
  original_title?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average: number;
  popularity?: number;
}

export interface RawTvItem {
  id: number;
  name: string;
  original_name?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  first_air_date?: string;
  vote_average: number;
  popularity?: number;
}

export interface RawMultiItem {
  id: number;
  media_type: 'movie' | 'tv' | 'person';
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  popularity?: number;
}

export interface RawCast {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface RawCrew {
  id: number;
  name: string;
  job: string;
  department: string;
}

export interface RawCreatedBy {
  id: number;
  name: string;
  profile_path: string | null;
}

export interface RawGenreItem {
  id: number;
  name: string;
}

export interface RawAggregateJob {
  credit_id?: string;
  job?: string;
  episode_count?: number;
}

export interface RawAggregateCrew {
  id: number;
  name: string;
  original_name?: string;
  department?: string;
  jobs?: RawAggregateJob[];
}

export interface RawImageItem {
  file_path: string;
  iso_639_1: string | null;
  vote_average?: number;
  width?: number;
  height?: number;
}

export interface RawImagesResponse {
  backdrops?: RawImageItem[];
  posters?: RawImageItem[];
  logos?: RawImageItem[];
}

export interface RawSeasonItem {
  id: number;
  name: string;
  season_number: number;
  poster_path: string | null;
  episode_count?: number;
}

export interface RawCompanyItem {
  id: number;
  name: string;
}

export interface RawMovieDetail {
  id: number;
  title: string;
  original_title?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date: string;
  vote_average: number;
  runtime: number | null;
  genres: RawGenreItem[];
  original_language: string;
  production_countries: { iso_3166_1: string; name: string }[];
  production_companies?: RawCompanyItem[];
  status: string;
  credits?: {
    cast: RawCast[];
    crew: RawCrew[];
  };
  images?: RawImagesResponse;
}

export interface RawTvEpisodeInfo {
  id: number;
  name: string;
  runtime?: number | null;
}

export interface RawTvDetail {
  id: number;
  name: string;
  original_name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  first_air_date: string;
  vote_average: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  created_by?: RawCreatedBy[];
  seasons?: RawSeasonItem[];
  genres: RawGenreItem[];
  original_language: string;
  origin_country?: string[];
  production_countries?: { iso_3166_1: string; name: string }[];
  production_companies?: RawCompanyItem[];
  networks?: RawCompanyItem[];
  last_episode_to_air?: RawTvEpisodeInfo | null;
  next_episode_to_air?: RawTvEpisodeInfo | null;
  status: string;
  credits?: {
    cast: RawCast[];
    crew: RawCrew[];
  };
  aggregate_credits?: {
    cast: RawCast[];
    crew: RawAggregateCrew[];
  };
  images?: RawImagesResponse;
}

export interface RawPaginatedResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface RawGenreListResponse {
  genres: RawGenreItem[];
}
