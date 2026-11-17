// src/services/tmdbApi.ts
// Modul komunikasi jaringan ke TMDB API v3.
// Menyertakan manajemen timeout 10 detik, AbortController untuk mencegah race condition,
// verifikasi keberadaan API Key dari variabel lingkungan (.env),
// dan pemanggilan paralel language=en-US untuk memastikan seluruh judul tontonan beraksara Latin (ABC).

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
import { apakahAksaraLatin } from '@/utils/latinHelper';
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
  queryParams.set('language', 'id-ID'); // Bahasa Indonesia wajib sebagai default

  // Menimpa atau menambahkan parameter (misal language=en-US jika disediakan)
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
 * Memanggil endpoint daftar film (movie) TMDB dalam bahasa Indonesia (id-ID) dan bahasa Inggris (en-US) secara paralel.
 * Mengapa paralel: TMDB sering mengembalikan judul asli (Hangul, Hanzi, Kana) saat language=id-ID bila terjemahan
 * Indonesia belum ada. Dengan mengambil versi en-US secara bersamaan (Promise.all), kita mendapatkan judul Latin resmi.
 * Bila panggilan en-US gagal atau batas waktu habis, fungsi tetap mengembalikan hasil id-ID tanpa menggagalkan seluruh daftar.
 */
async function ambilMovieDenganJudulEn(
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  const [dataId, dataEn] = await Promise.all([
    tmdbFetch<RawPaginatedResponse<RawMovieItem>>(endpoint, params, signal),
    tmdbFetch<RawPaginatedResponse<RawMovieItem>>(
      endpoint,
      { ...params, language: 'en-US' },
      signal
    ).catch(() => null),
  ]);

  const mapDataEn = new Map<
    number,
    { title?: string; poster_path?: string | null; backdrop_path?: string | null }
  >();
  if (dataEn?.results) {
    dataEn.results.forEach((item) => {
      if (item.id) {
        mapDataEn.set(item.id, {
          title: item.title,
          poster_path: item.poster_path,
          backdrop_path: item.backdrop_path,
        });
      }
    });
  }

  return dataId.results.map((item) => {
    const en = mapDataEn.get(item.id);
    return adaptasiItemMovie(item, en?.title, en?.poster_path, en?.backdrop_path);
  });
}

/**
 * Memanggil endpoint daftar serial TV TMDB dalam bahasa Indonesia (id-ID) dan bahasa Inggris (en-US) secara paralel.
 * Menggabungkan judul en-US serta poster/backdrop cadangan berdasarkan ID.
 */
async function ambilTvDenganJudulEn(
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  const [dataId, dataEn] = await Promise.all([
    tmdbFetch<RawPaginatedResponse<RawTvItem>>(endpoint, params, signal),
    tmdbFetch<RawPaginatedResponse<RawTvItem>>(
      endpoint,
      { ...params, language: 'en-US' },
      signal
    ).catch(() => null),
  ]);

  const mapDataEn = new Map<
    number,
    { name?: string; poster_path?: string | null; backdrop_path?: string | null }
  >();
  if (dataEn?.results) {
    dataEn.results.forEach((item) => {
      if (item.id) {
        mapDataEn.set(item.id, {
          name: item.name,
          poster_path: item.poster_path,
          backdrop_path: item.backdrop_path,
        });
      }
    });
  }

  return dataId.results.map((item) => {
    const en = mapDataEn.get(item.id);
    return adaptasiItemTv(item, en?.name, en?.poster_path, en?.backdrop_path);
  });
}

/**
 * US-01: Pencarian Multi (/search/multi).
 * Menyaring hanya hasil dengan media_type 'movie' dan 'tv' (menghilangkan person).
 * Mengambil versi id-ID dan en-US secara paralel agar judul Latin dan poster cadangan selalu tersedia.
 */
export async function cariMulti(
  query: string,
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  if (!query || query.trim() === '') return [];

  const params = { query: query.trim(), page: halaman, include_adult: 'false' };

  const [dataId, dataEn] = await Promise.all([
    tmdbFetch<RawPaginatedResponse<RawMultiItem>>('/search/multi', params, signal),
    tmdbFetch<RawPaginatedResponse<RawMultiItem>>(
      '/search/multi',
      { ...params, language: 'en-US' },
      signal
    ).catch(() => null),
  ]);

  // Petakan data bahasa Inggris (judul, poster, backdrop) dengan kunci gabungan jenis dan ID
  const mapDataEn = new Map<
    string,
    { title?: string; poster_path?: string | null; backdrop_path?: string | null }
  >();
  if (dataEn?.results) {
    dataEn.results.forEach((item) => {
      if (item.id && item.media_type) {
        const judul = item.media_type === 'movie' ? item.title : item.name;
        mapDataEn.set(`${item.media_type}_${item.id}`, {
          title: judul,
          poster_path: item.poster_path,
          backdrop_path: item.backdrop_path,
        });
      }
    });
  }

  const daftarHasil: ItemTontonan[] = [];
  dataId.results.forEach((item) => {
    const en = item.media_type ? mapDataEn.get(`${item.media_type}_${item.id}`) : undefined;
    const diadaptasi = adaptasiItemMulti(
      item,
      en?.title,
      en?.poster_path,
      en?.backdrop_path
    );
    if (diadaptasi) {
      daftarHasil.push(diadaptasi);
    }
  });

  return daftarHasil;
}

/**
 * US-03: Mengambil daftar film yang sedang tayang di bioskop secara global.
 * Memanggil endpoint /movie/now_playing tanpa parameter region, dengan judul Latin via panggilan paralel.
 */
export async function ambilSedangTayang(
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  return ambilMovieDenganJudulEn('/movie/now_playing', { page: halaman }, signal);
}

/**
 * US-03: Mengambil daftar film atau serial TV populer dengan judul beraksara Latin.
 */
export async function ambilPopuler(
  jenis: 'movie' | 'tv',
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  if (jenis === 'movie') {
    return ambilMovieDenganJudulEn('/movie/popular', { page: halaman }, signal);
  } else {
    return ambilTvDenganJudulEn('/tv/popular', { page: halaman }, signal);
  }
}

/**
 * US-04: Mengambil tontonan berdasarkan Tab Kategori di Beranda.
 * Menangani aturan khusus untuk Anime, Donghua, Drakor, dan Film.
 * Semua hasil diurutkan dengan sort_by=popularity.desc (untuk gabungan movie + tv, diurutkan sisi klien).
 */
export async function ambilKategori(
  kategori: KategoriTab,
  halaman = 1,
  signal?: AbortSignal
): Promise<ItemTontonan[]> {
  if (kategori === 'film') {
    return ambilMovieDenganJudulEn(
      '/discover/movie',
      {
        page: halaman,
        sort_by: 'popularity.desc',
        include_adult: 'false',
      },
      signal
    );
  }

  if (kategori === 'anime') {
    // Anime: Bahasa Jepang (ja) + Genre Animasi (16)
    // Diambil dari movie dan tv sekaligus secara paralel, lalu digabungkan dan diurutkan berdasarkan popularitas
    const [resMovie, resTv] = await Promise.all([
      ambilMovieDenganJudulEn(
        '/discover/movie',
        {
          with_original_language: 'ja',
          with_genres: '16',
          sort_by: 'popularity.desc',
          page: halaman,
        },
        signal
      ),
      ambilTvDenganJudulEn(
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

    const gabungan: ItemTontonan[] = [...resMovie, ...resTv];
    // Urutkan gabungan movie + tv secara akurat berdasarkan popularitas tertinggi
    return gabungan.sort((a, b) => (b.popularitas ?? 0) - (a.popularitas ?? 0));
  }

  if (kategori === 'donghua') {
    // Donghua: Bahasa Tionghoa (zh) + Genre Animasi (16)
    // Diambil dari movie dan tv sekaligus secara paralel, lalu digabungkan dan diurutkan berdasarkan popularitas
    const [resMovie, resTv] = await Promise.all([
      ambilMovieDenganJudulEn(
        '/discover/movie',
        {
          with_original_language: 'zh',
          with_genres: '16',
          sort_by: 'popularity.desc',
          page: halaman,
        },
        signal
      ),
      ambilTvDenganJudulEn(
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

    const gabungan: ItemTontonan[] = [...resMovie, ...resTv];
    // Urutkan gabungan movie + tv secara akurat berdasarkan popularitas tertinggi
    return gabungan.sort((a, b) => (b.popularitas ?? 0) - (a.popularitas ?? 0));
  }

  if (kategori === 'drakor') {
    // Drakor: Serial TV Korea (ko) tanpa genre animasi (16), berita (10763), reality (10764), dan talk show (10767)
    return ambilTvDenganJudulEn(
      '/discover/tv',
      {
        with_original_language: 'ko',
        without_genres: '16,10763,10764,10767',
        sort_by: 'popularity.desc',
        page: halaman,
      },
      signal
    );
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
 * Mengapa ada permintaan tambahan language=en-US yang digabungkan:
 * 1. TMDB sering kali belum memiliki terjemahan sinopsis berbahasa Indonesia (id-ID) untuk judul tertentu.
 * 2. TMDB sering memberikan judul beraksara asing (Hangul, Hanzi, Kana) jika terjemahan Indonesia kosong.
 * Jika sinopsis id-ID kosong atau judul belum beraksara Latin, fungsi ini melakukan satu panggilan tambahan
 * language=en-US untuk sekaligus memperoleh sinopsis cadangan dan judul bahasa Inggris (tanpa permintaan duplikat).
 * Bila panggilan en-US gagal, proses tetap berjalan aman dengan memanfaatkan romanisasi judul dan sinopsis fallback.
 */
export async function ambilDetail(
  jenis: 'movie' | 'tv',
  id: number | string,
  signal?: AbortSignal
): Promise<DetailTontonan> {
  if (jenis === 'movie') {
    // 1. Ambil detail film utama berbahasa Indonesia (id-ID) beserta credits dan images
    // Menggabungkan append_to_response=credits,images dan include_image_language=id,en,null
    // TANPA membuat permintaan baru.
    const data = await tmdbFetch<RawMovieDetail>(
      `/movie/${id}`,
      {
        append_to_response: 'credits,images',
        include_image_language: 'id,en,null',
      },
      signal
    );

    const butuhSinopsisEn = !data.overview || data.overview.trim() === '';
    const butuhJudulEn = !apakahAksaraLatin(data.title);
    const butuhPosterEn = !data.poster_path;

    let sinopsisEn: string | null = null;
    let judulEn: string | null = null;
    let posterEn: string | null = null;

    // 2. Jika butuh sinopsis, judul, atau poster bahasa Inggris, panggil endpoint en-US dalam SATU permintaan efisien
    if (butuhSinopsisEn || butuhJudulEn || butuhPosterEn) {
      try {
        const dataEn = await tmdbFetch<RawMovieDetail>(
          `/movie/${id}`,
          { language: 'en-US' },
          signal
        );
        if (butuhSinopsisEn) {
          sinopsisEn = dataEn.overview?.trim() || null;
        }
        if (dataEn.title && apakahAksaraLatin(dataEn.title)) {
          judulEn = dataEn.title.trim();
        }
        if (dataEn.poster_path) {
          posterEn = dataEn.poster_path.trim();
        }
      } catch {
        // Jika panggilan fallback gagal, biarkan tetap null agar adapter memakai placeholder atau romanisasi
      }
    }

    return adaptasiDetailMovie(data, sinopsisEn, judulEn, cacheAliasLatinOrang, posterEn);
  } else {
    // 1. Ambil detail serial TV utama berbahasa Indonesia (id-ID) beserta credits, aggregate_credits, dan images
    // Menggabungkan append_to_response=credits,aggregate_credits,images dan include_image_language=id,en,null
    // TANPA membuat permintaan baru.
    const data = await tmdbFetch<RawTvDetail>(
      `/tv/${id}`,
      {
        append_to_response: 'credits,aggregate_credits,images',
        include_image_language: 'id,en,null',
      },
      signal
    );

    const butuhSinopsisEn = !data.overview || data.overview.trim() === '';
    const butuhJudulEn = !apakahAksaraLatin(data.name);
    const butuhPosterEn = !data.poster_path;

    let sinopsisEn: string | null = null;
    let judulEn: string | null = null;
    let posterEn: string | null = null;

    // 2. Jika butuh sinopsis, judul, atau poster bahasa Inggris, panggil endpoint en-US dalam SATU permintaan efisien
    if (butuhSinopsisEn || butuhJudulEn || butuhPosterEn) {
      try {
        const dataEn = await tmdbFetch<RawTvDetail>(
          `/tv/${id}`,
          { language: 'en-US' },
          signal
        );
        if (butuhSinopsisEn) {
          sinopsisEn = dataEn.overview?.trim() || null;
        }
        if (dataEn.name && apakahAksaraLatin(dataEn.name)) {
          judulEn = dataEn.name.trim();
        }
        if (dataEn.poster_path) {
          posterEn = dataEn.poster_path.trim();
        }
      } catch {
        // Jika panggilan fallback gagal, biarkan tetap null agar adapter memakai placeholder atau romanisasi
      }
    }

    return adaptasiDetailTv(data, sinopsisEn, judulEn, cacheAliasLatinOrang, posterEn);
  }
}

/**
 * Cache dalam memori untuk menyimpan alias nama Latin dari person ID TMDB.
 * Mencegah pemanggilan jaringan berulang ke endpoint /person/{id}.
 */
export const cacheAliasLatinOrang = new Map<number, string>();

/**
 * Mengambil nama alias beraksara Latin untuk satu person ID dari endpoint /person/{id}?language=en-US.
 * Prioritas: alias Latin pertama dari also_known_as, lalu nama utama jika beraksara Latin.
 * Menggunakan timeout 10 detik dan AbortController.
 */
export async function ambilAliasLatinPerson(
  id: number,
  signal?: AbortSignal
): Promise<string | null> {
  if (cacheAliasLatinOrang.has(id)) {
    return cacheAliasLatinOrang.get(id) || null;
  }

  try {
    interface RawPersonResponse {
      name?: string;
      also_known_as?: string[];
    }

    const data = await tmdbFetch<RawPersonResponse>(
      `/person/${id}`,
      { language: 'en-US' },
      signal
    );

    // 1. Prioritaskan alias beraksara Latin pertama dari also_known_as
    if (data.also_known_as && Array.isArray(data.also_known_as)) {
      for (const alias of data.also_known_as) {
        if (apakahAksaraLatin(alias)) {
          const aliasBersih = alias.trim();
          cacheAliasLatinOrang.set(id, aliasBersih);
          return aliasBersih;
        }
      }
    }

    // 2. Jika also_known_as tidak ada alias Latin, periksa nama utama en-US
    if (data.name && apakahAksaraLatin(data.name)) {
      const namaBersih = data.name.trim();
      cacheAliasLatinOrang.set(id, namaBersih);
      return namaBersih;
    }

    return null;
  } catch {
    // Bila terjadi error jaringan atau timeout, kembalikan null tanpa melemparkan error
    return null;
  }
}

/**
 * Memperbarui nama-nama orang (pembuat dan pemain) di objek DetailTontonan yang masih beraksara non-Latin
 * dengan mengambil alias Latin secara asinkron di latar belakang.
 * - Dibatasi maksimal 12 orang pertama yang masih non-Latin.
 * - Menggunakan AbortController dan timeout 10 detik.
 * - Mengembalikan objek DetailTontonan yang diperbarui atau null jika tidak ada perubahan.
 */
export async function resolusiNamaLatinDetail(
  detail: DetailTontonan,
  signal?: AbortSignal
): Promise<DetailTontonan | null> {
  const orangPerluResolusi: { id: number; tipe: 'pembuat' | 'pemain' }[] = [];
  const idTerdaftar = new Set<number>();

  // 1. Cek sutradara atau kreator
  if (detail.pembuatList) {
    for (const p of detail.pembuatList) {
      if (!apakahAksaraLatin(p.nama) && !idTerdaftar.has(p.id)) {
        idTerdaftar.add(p.id);
        orangPerluResolusi.push({ id: p.id, tipe: 'pembuat' });
      }
    }
  }

  // 2. Cek pemain utama
  for (const aktor of detail.pemain) {
    if (!apakahAksaraLatin(aktor.nama) && !idTerdaftar.has(aktor.id)) {
      idTerdaftar.add(aktor.id);
      orangPerluResolusi.push({ id: aktor.id, tipe: 'pemain' });
    }
  }

  // Batasi maksimal 12 orang pertama
  const targetResolusi = orangPerluResolusi.slice(0, 12);
  if (targetResolusi.length === 0) {
    return null;
  }

  // Ambil alias secara paralel untuk orang-orang tersebut
  const hasilResolusi = await Promise.all(
    targetResolusi.map(async (target) => {
      const alias = await ambilAliasLatinPerson(target.id, signal);
      return { id: target.id, alias };
    })
  );

  let adaPerubahan = false;
  const mapAliasBaru = new Map<number, string>();
  for (const item of hasilResolusi) {
    if (item.alias) {
      mapAliasBaru.set(item.id, item.alias);
      adaPerubahan = true;
    }
  }

  if (!adaPerubahan) {
    return null;
  }

  // Buat salinan DetailTontonan dengan nama-nama Latin baru
  const pembuatListBaru = detail.pembuatList?.map((p) => {
    if (mapAliasBaru.has(p.id)) {
      return { ...p, nama: mapAliasBaru.get(p.id)! };
    }
    return p;
  });

  const pemainBaru = detail.pemain.map((aktor) => {
    if (mapAliasBaru.has(aktor.id)) {
      return { ...aktor, nama: mapAliasBaru.get(aktor.id)! };
    }
    return aktor;
  });

  const sutradaraAtauKreatorBaru = pembuatListBaru
    ? pembuatListBaru.map((p) => p.nama).join(', ')
    : detail.sutradaraAtauKreator;

  return {
    ...detail,
    pembuatList: pembuatListBaru,
    sutradaraAtauKreator: sutradaraAtauKreatorBaru || detail.sutradaraAtauKreator,
    pemain: pemainBaru,
  };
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
 * Untuk urutan A-Z/Z-A, kita mengambil 3 halaman pertama (hingga 60 item) secara paralel,
 * sekaligus memanggil versi language=en-US agar seluruh judul tontonan beraksara Latin.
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

  // Muat hingga 3 halaman secara paralel untuk id-ID dan en-US
  const halamanPromises = [1, 2, 3].map((page) =>
    Promise.all([
      tmdbFetch<RawPaginatedResponse<RawMovieItem | RawTvItem>>(
        endpoint,
        { ...baseParams, page },
        signal
      ).catch(() => ({ results: [], total_pages: 1 } as unknown as RawPaginatedResponse<RawMovieItem | RawTvItem>)),
      tmdbFetch<RawPaginatedResponse<RawMovieItem | RawTvItem>>(
        endpoint,
        { ...baseParams, page, language: 'en-US' },
        signal
      ).catch(() => null),
    ])
  );

  const responses = await Promise.all(halamanPromises);
  const totalPages = responses[0]?.[0]?.total_pages || 1;

  // Petakan data bahasa Inggris (judul, poster, backdrop) berdasarkan id
  const mapDataEn = new Map<
    number,
    { title?: string; poster_path?: string | null; backdrop_path?: string | null }
  >();
  responses.forEach(([, resEn]) => {
    if (resEn?.results) {
      resEn.results.forEach((item) => {
        const title = (item as RawMovieItem).title || (item as RawTvItem).name;
        if (item.id) {
          mapDataEn.set(item.id, {
            title,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
          });
        }
      });
    }
  });

  const semuaItem: ItemTontonan[] = [];
  responses.forEach(([resId]) => {
    resId.results.forEach((item) => {
      const en = mapDataEn.get(item.id);
      if (jenis === 'movie') {
        semuaItem.push(
          adaptasiItemMovie(
            item as RawMovieItem,
            en?.title,
            en?.poster_path,
            en?.backdrop_path
          )
        );
      } else {
        semuaItem.push(
          adaptasiItemTv(
            item as RawTvItem,
            en?.title,
            en?.poster_path,
            en?.backdrop_path
          )
        );
      }
    });
  });

  return { items: semuaItem, totalPages };
}

/**
 * US-05: Mengambil 1 tontonan acak pada genre dan filter tahun aktif.
 * Mengikuti aturan proposal: batasi total_pages hingga 500, pilih 1 halaman acak, lalu pilih 1 judul acak.
 * Memastikan judul beraksara Latin melalui adapter dan fallback en-US bila diperlukan.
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

  // Periksa apakah judul atau poster perlu fallback bahasa Inggris
  let judulEn: string | null = null;
  let posterEn: string | null = null;
  let backdropEn: string | null = null;
  const judulMentah =
    jenis === 'movie' ? (itemTerpilih as RawMovieItem).title : (itemTerpilih as RawTvItem).name;
  const butuhJudulEn = !apakahAksaraLatin(judulMentah);
  const butuhPosterEn = !itemTerpilih.poster_path;

  if (butuhJudulEn || butuhPosterEn) {
    try {
      const itemDetailEn = await tmdbFetch<{
        title?: string;
        name?: string;
        poster_path?: string | null;
        backdrop_path?: string | null;
      }>(
        `/${jenis}/${itemTerpilih.id}`,
        { language: 'en-US' },
        signal
      );
      judulEn = (jenis === 'movie' ? itemDetailEn.title : itemDetailEn.name) || null;
      posterEn = itemDetailEn.poster_path || null;
      backdropEn = itemDetailEn.backdrop_path || null;
    } catch {
      // Abaikan jika gagal, adapter akan meromanisasi judul asli atau memakai fallback
    }
  }

  return jenis === 'movie'
    ? adaptasiItemMovie(itemTerpilih as RawMovieItem, judulEn, posterEn, backdropEn)
    : adaptasiItemTv(itemTerpilih as RawTvItem, judulEn, posterEn, backdropEn);
}
