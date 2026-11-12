// src/services/tmdbApi.ts
// Modul komunikasi jaringan ke TMDB API v3.
// Menyertakan manajemen timeout 10 detik, AbortController untuk mencegah race condition,
// dan verifikasi keberadaan API Key dari variabel lingkungan (.env).

import {
  DetailTontonan,
  Genre,
  ItemTontonan,
  KategoriTab,
  RawGenreListResponse,
  RawMovieDetail,
  RawMovieItem,
  RawMultiItem,
  RawPaginatedResponse,
  RawTvDetail,
  RawTvItem,
} from '@/types/tmdb';
import {
  adaptasiDetailMovie,
  adaptasiDetailTv,
  adaptasiItemMovie,
  adaptasiItemMulti,
  adaptasiItemTv,
} from '@/utils/tmdbAdapter';

const BASE_URL = 'https://api.themoviedb.org/3';
const BATAS_WAKTU_MS = 10000; // Timeout 10 detik sesuai aturan

/**
 * Mendapatkan API Key TMDB dari variabel lingkungan.
 * Memberikan pesan error yang jelas jika API key belum dikonfigurasi.
 */
function dapatkanApiKey(): string {
  const apiKey = process.env.EXPO_PUBLIC_TMDB_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error(
      'API key TMDB belum diatur (.env). Pastikan EXPO_PUBLIC_TMDB_KEY sudah diisi dan restart server Expo.'
    );
  }
  return apiKey.trim();
}

/**
 * Fungsi pembantu umum untuk melakukan fetch ke TMDB dengan parameter wajib, timeout 10 detik, dan sinyal pembatalan.
 */
async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
  externalSignal?: AbortSignal
): Promise<T> {
  const apiKey = dapatkanApiKey();

  // Susun query parameter
  const queryParams = new URLSearchParams();
  queryParams.set('api_key', apiKey);
  queryParams.set('language', 'id-ID'); // Bahasa Indonesia wajib

  Object.entries(params).forEach(([kunci, nilai]) => {
    if (nilai !== undefined && nilai !== null && nilai !== '') {
      queryParams.set(kunci, String(nilai));
    }
  });

  const url = `${BASE_URL}${endpoint}?${queryParams.toString()}`;

  // Gabungkan timeout 10 detik dengan externalSignal (AbortController)
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error('Koneksi batas waktu habis (timeout 10 detik). Silakan coba lagi.'));
  }, BATAS_WAKTU_MS);

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', () => {
        clearTimeout(timer);
        controller.abort();
      });
    }
  }

  try {
    const respon = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!respon.ok) {
      if (respon.status === 401) {
        throw new Error('API key TMDB tidak valid atau ditolak (401). Silakan periksa file .env.');
      }
      if (respon.status === 404) {
        throw new Error('Data tontonan tidak ditemukan di TMDB (404).');
      }
      throw new Error(`Permintaan ke TMDB gagal dengan status: ${respon.status} ${respon.statusText}`);
    }

    const data: T = await respon.json();
    return data;
  } catch (error: unknown) {
    clearTimeout(timer);
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('Permintaan dibatalkan.');
      }
      throw error;
    }
    throw new Error('Terjadi kesalahan jaringan yang tidak terduga.');
  }
}

/**
 * US-01: Pencarian Multi (/search/multi).
 * Menyaring hanya hasil dengan media_type 'movie' dan 'tv' (menghilangkan person).
 */
export async function cariMulti(
  query: string,
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  if (!query || query.trim() === '') return [];

  const data = await tmdbFetch<RawPaginatedResponse<RawMultiItem>>(
    '/search/multi',
    { query: query.trim(), page: halaman, include_adult: 'false' },
    signal
  );

  const daftarHasil: ItemTontonan[] = [];
  data.results.forEach((item) => {
    const diadaptasi = adaptasiItemMulti(item);
    if (diadaptasi) {
      daftarHasil.push(diadaptasi);
    }
  });

  return daftarHasil;
}

/**
 * US-03: Mengambil daftar film yang sedang tayang di bioskop secara global.
 * Memanggil endpoint /movie/now_playing tanpa parameter region.
 */
export async function ambilSedangTayang(
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  const data = await tmdbFetch<RawPaginatedResponse<RawMovieItem>>(
    '/movie/now_playing',
    { page: halaman },
    signal
  );

  return data.results.map(adaptasiItemMovie);
}

/**
 * US-03: Mengambil daftar film atau serial TV populer.
 */
export async function ambilPopuler(
  jenis: 'movie' | 'tv',
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  if (jenis === 'movie') {
    const data = await tmdbFetch<RawPaginatedResponse<RawMovieItem>>(
      '/movie/popular',
      { page: halaman },
      signal
    );
    return data.results.map(adaptasiItemMovie);
  } else {
    const data = await tmdbFetch<RawPaginatedResponse<RawTvItem>>(
      '/tv/popular',
      { page: halaman },
      signal
    );
    return data.results.map(adaptasiItemTv);
  }
}

/**
 * US-04: Mengambil tontonan berdasarkan Tab Kategori di Beranda.
 * Menangani aturan khusus untuk Anime, Donghua, Drakor, dan Film.
 */
export async function ambilKategori(
  kategori: KategoriTab,
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  if (kategori === 'film') {
    const data = await tmdbFetch<RawPaginatedResponse<RawMovieItem>>(
      '/discover/movie',
      {
        page: halaman,
        sort_by: 'popularity.desc',
        include_adult: 'false',
      },
      signal
    );
    return data.results.map(adaptasiItemMovie);
  }

  if (kategori === 'anime') {
    // Anime: Bahasa Jepang (ja) + Genre Animasi (16)
    // Diambil dari movie dan tv sekaligus, lalu digabungkan dan diurutkan berdasarkan popularitas (popularity.desc)
    const [resMovie, resTv] = await Promise.all([
      tmdbFetch<RawPaginatedResponse<RawMovieItem>>(
        '/discover/movie',
        {
          with_original_language: 'ja',
          with_genres: '16',
          sort_by: 'popularity.desc',
          page: halaman,
        },
        signal
      ),
      tmdbFetch<RawPaginatedResponse<RawTvItem>>(
        '/discover/tv',
        {
          with_original_language: 'ja',
          with_genres: '16',
          sort_by: 'popularity.desc',
          page: halaman,
        },
        signal
      ),
    ]);

    const gabungan: ItemTontonan[] = [
      ...resMovie.results.map(adaptasiItemMovie),
      ...resTv.results.map(adaptasiItemTv),
    ];
    // Urutkan gabungan movie + tv secara akurat berdasarkan popularitas tertinggi
    return gabungan.sort((a, b) => (b.popularitas ?? 0) - (a.popularitas ?? 0));
  }

  if (kategori === 'donghua') {
    // Donghua: Bahasa Tionghoa (zh) + Genre Animasi (16)
    // Diambil dari movie dan tv sekaligus, lalu digabungkan dan diurutkan berdasarkan popularitas (popularity.desc)
    const [resMovie, resTv] = await Promise.all([
      tmdbFetch<RawPaginatedResponse<RawMovieItem>>(
        '/discover/movie',
        {
          with_original_language: 'zh',
          with_genres: '16',
          sort_by: 'popularity.desc',
          page: halaman,
        },
        signal
      ),
      tmdbFetch<RawPaginatedResponse<RawTvItem>>(
        '/discover/tv',
        {
          with_original_language: 'zh',
          with_genres: '16',
          sort_by: 'popularity.desc',
          page: halaman,
        },
        signal
      ),
    ]);

    const gabungan: ItemTontonan[] = [
      ...resMovie.results.map(adaptasiItemMovie),
      ...resTv.results.map(adaptasiItemTv),
    ];
    // Urutkan gabungan movie + tv secara akurat berdasarkan popularitas tertinggi
    return gabungan.sort((a, b) => (b.popularitas ?? 0) - (a.popularitas ?? 0));
  }

  if (kategori === 'drakor') {
    // Drakor: Serial TV Korea (ko) tanpa genre animasi (16), berita (10763), reality (10764), dan talk show (10767)
    const data = await tmdbFetch<RawPaginatedResponse<RawTvItem>>(
      '/discover/tv',
      {
        with_original_language: 'ko',
        without_genres: '16,10763,10764,10767',
        sort_by: 'popularity.desc',
        page: halaman,
      },
      signal
    );
    return data.results.map(adaptasiItemTv);
  }

  // Default 'semua': Gabungan film populer & serial TV populer, diurutkan berdasarkan popularitas
  const [popMovie, popTv] = await Promise.all([
    ambilPopuler('movie', halaman, signal),
    ambilPopuler('tv', halaman, signal),
  ]);

  const hasilSemua: ItemTontonan[] = [...popMovie, ...popTv].sort(
    (a, b) => (b.popularitas ?? 0) - (a.popularitas ?? 0)
  );
  return hasilSemua;
}

/**
 * US-02: Mengambil detail lengkap tontonan beserta credits (pemeran & kru).
 * Mengapa ada permintaan tambahan language=en-US:
 * TMDB sering kali belum memiliki terjemahan sinopsis berbahasa Indonesia (id-ID) untuk judul tertentu.
 * Jika sinopsis id-ID kosong atau hanya spasi, fungsi ini akan melakukan permintaan tambahan
 * dengan language=en-US (tetap dengan batas waktu timeout 10 detik dan AbortController).
 * Jika sinopsis bahasa Inggris tersedia, teks tersebut akan diteruskan ke adapter agar pengguna
 * tetap bisa membaca deskripsi tontonan disertai catatan khusus.
 */
export async function ambilDetail(
  jenis: 'movie' | 'tv',
  id: number | string,
  signal?: AbortSignal
): Promise<DetailTontonan> {
  if (jenis === 'movie') {
    // 1. Ambil detail film utama berbahasa Indonesia (id-ID) beserta daftar pemain & kru
    const data = await tmdbFetch<RawMovieDetail>(
      `/movie/${id}`,
      { append_to_response: 'credits' },
      signal
    );

    let sinopsisEn: string | null = null;

    // 2. Jika sinopsis Indonesia kosong, ambil sinopsis bahasa Inggris sebagai fallback
    if (!data.overview || data.overview.trim() === '') {
      try {
        const dataEn = await tmdbFetch<RawMovieDetail>(
          `/movie/${id}`,
          { language: 'en-US' },
          signal
        );
        sinopsisEn = dataEn.overview?.trim() || null;
      } catch {
        // Jika panggilan fallback gagal, biarkan sinopsisEn tetap null agar adapter memakai placeholder
      }
    }

    return adaptasiDetailMovie(data, sinopsisEn);
  } else {
    // 1. Ambil detail serial TV utama berbahasa Indonesia (id-ID) beserta daftar pemain & kru
    const data = await tmdbFetch<RawTvDetail>(
      `/tv/${id}`,
      { append_to_response: 'credits' },
      signal
    );

    let sinopsisEn: string | null = null;

    // 2. Jika sinopsis Indonesia kosong, ambil sinopsis bahasa Inggris sebagai fallback
    if (!data.overview || data.overview.trim() === '') {
      try {
        const dataEn = await tmdbFetch<RawTvDetail>(
          `/tv/${id}`,
          { language: 'en-US' },
          signal
        );
        sinopsisEn = dataEn.overview?.trim() || null;
      } catch {
        // Jika panggilan fallback gagal, biarkan sinopsisEn tetap null agar adapter memakai placeholder
      }
    }

    return adaptasiDetailTv(data, sinopsisEn);
  }
}

/**
 * US-05: Mengambil daftar genre resmi TMDB (dibedakan antara movie dan tv).
 */
export async function ambilDaftarGenre(
  jenis: 'movie' | 'tv',
  signal?: AbortSignal
): Promise<Genre[]> {
  const data = await tmdbFetch<RawGenreListResponse>(
    `/genre/${jenis}/list`,
    {},
    signal
  );

  return (data.genres || []).map((g) => ({
    id: g.id,
    nama: g.name,
  }));
}

/**
 * US-05 & US-06: Mengambil data tontonan berdasarkan genre dan opsi filter tahun.
 * Untuk urutan A-Z/Z-A, kita mengambil 3 halaman pertama (hingga 60 item) agar pengurutan alfabetis di sisi klien lengkap.
 */
export async function ambilTontonanGenre(
  jenis: 'movie' | 'tv',
  genreId: number | string,
  tahun?: string,
  signal?: AbortSignal
): Promise<{ items: ItemTontonan[]; totalPages: number }> {
  const endpoint = jenis === 'movie' ? '/discover/movie' : '/discover/tv';

  const baseParams: Record<string, string | number | undefined> = {
    with_genres: String(genreId),
    sort_by: 'popularity.desc',
    include_adult: 'false',
  };

  // Filter tahun spesifik
  if (tahun && tahun !== 'semua') {
    if (jenis === 'movie') {
      baseParams.primary_release_year = tahun;
    } else {
      baseParams.first_air_date_year = tahun;
    }
  }

  // Muat hingga 3 halaman secara paralel untuk mendapatkan kumpulan data yang cukup bagi pengurutan & pengelompokan
  const halamanPromises = [1, 2, 3].map((page) =>
    tmdbFetch<RawPaginatedResponse<RawMovieItem | RawTvItem>>(
      endpoint,
      { ...baseParams, page },
      signal
    ).catch(() => ({ results: [], total_pages: 1 } as unknown as RawPaginatedResponse<RawMovieItem | RawTvItem>))
  );

  const responses = await Promise.all(halamanPromises);
  const totalPages = responses[0]?.total_pages || 1;

  const semuaItem: ItemTontonan[] = [];
  responses.forEach((res) => {
    res.results.forEach((item) => {
      if (jenis === 'movie') {
        semuaItem.push(adaptasiItemMovie(item as RawMovieItem));
      } else {
        semuaItem.push(adaptasiItemTv(item as RawTvItem));
      }
    });
  });

  return { items: semuaItem, totalPages };
}

/**
 * US-05: Mengambil 1 tontonan acak pada genre dan filter tahun aktif.
 * Mengikuti aturan proposal: batasi total_pages hingga 500, pilih 1 halaman acak, lalu pilih 1 judul acak.
 */
export async function ambilTontonanAcak(
  jenis: 'movie' | 'tv',
  genreId: number | string,
  tahun?: string,
  signal?: AbortSignal
): Promise<ItemTontonan> {
  const endpoint = jenis === 'movie' ? '/discover/movie' : '/discover/tv';

  const baseParams: Record<string, string | number | undefined> = {
    with_genres: String(genreId),
    include_adult: 'false',
  };

  if (tahun && tahun !== 'semua') {
    if (jenis === 'movie') {
      baseParams.primary_release_year = tahun;
    } else {
      baseParams.first_air_date_year = tahun;
    }
  }

  // Panggilan pertama untuk mengetahui total_pages
  const resAwal = await tmdbFetch<RawPaginatedResponse<RawMovieItem | RawTvItem>>(
    endpoint,
    { ...baseParams, page: 1 },
    signal
  );

  if (!resAwal.results || resAwal.results.length === 0) {
    throw new Error('Tidak ada tontonan yang tersedia untuk diacak pada genre ini.');
  }

  const maksHalaman = Math.min(resAwal.total_pages || 1, 500);
  const halamanAcak = Math.floor(Math.random() * maksHalaman) + 1;

  let hasilList = resAwal.results;
  if (halamanAcak > 1) {
    const resAcak = await tmdbFetch<RawPaginatedResponse<RawMovieItem | RawTvItem>>(
      endpoint,
      { ...baseParams, page: halamanAcak },
      signal
    );
    if (resAcak.results && resAcak.results.length > 0) {
      hasilList = resAcak.results;
    }
  }

  const indeksAcak = Math.floor(Math.random() * hasilList.length);
  const itemTerpilih = hasilList[indeksAcak];

  return jenis === 'movie'
    ? adaptasiItemMovie(itemTerpilih as RawMovieItem)
    : adaptasiItemTv(itemTerpilih as RawTvItem);
}
