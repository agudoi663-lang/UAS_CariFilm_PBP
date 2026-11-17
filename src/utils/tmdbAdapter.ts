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
 * Menentukan path poster terbaik untuk item daftar (beranda, kategori, pencarian, genre, favorit).
 * Mengapa hierarki fallback ini diterapkan:
 * Sebagian tontonan langka atau judul tertentu tidak memiliki poster_path dalam respons language=id-ID.
 * Tanpa menambah panggilan jaringan baru, fungsi ini memanfaatkan:
 * 1. poster_path dari respons id-ID
 * 2. poster_path dari respons en-US (yang telah diambil secara paralel)
 * 3. backdrop_path dari id-ID sebagai visual pengganti dengan rasio 2:3 center crop
 * 4. backdrop_path dari en-US
 * 5. null jika tidak ada gambar sama sekali di TMDB (UI akan menampilkan placeholder)
 */
export function pilihPosterItem(
  posterId?: string | null,
  posterEn?: string | null,
  backdropId?: string | null,
  backdropEn?: string | null
): string | null {
  if (posterId && posterId.trim() !== '') return posterId.trim();
  if (posterEn && posterEn.trim() !== '') return posterEn.trim();
  if (backdropId && backdropId.trim() !== '') return backdropId.trim();
  if (backdropEn && backdropEn.trim() !== '') return backdropEn.trim();
  return null;
}

/**
 * Menentukan path poster terbaik untuk halaman detail (/detail/:jenis/:id).
 * Mengapa hierarki prioritas ini diterapkan:
 * Menggabungkan append_to_response=images (include_image_language=id,en,null) pada permintaan yang sudah ada
 * TANPA membuat permintaan baru.
 * 1. poster_path id-ID
 * 2. poster_path en-US (bila ada panggilan en-US)
 * 3. images.posters dengan iso_639_1 == 'id'
 * 4. images.posters dengan iso_639_1 == 'en'
 * 5. images.posters dengan iso_639_1 == null
 * 6. images.posters elemen pertama apa pun yang valid
 * 7. (untuk serial TV) poster_path dari musim pertama yang punya poster (seasons[].poster_path)
 * 8. backdrop_path (sebagai fallback visual 2:3 center crop)
 * 9. null (placeholder)
 */
export function pilihPosterDetail(
  raw: RawMovieDetail | RawTvDetail,
  posterEn?: string | null
): string | null {
  // 1. poster_path id-ID
  if (raw.poster_path && raw.poster_path.trim() !== '') {
    return raw.poster_path.trim();
  }

  // 2. poster_path en-US
  if (posterEn && posterEn.trim() !== '') {
    return posterEn.trim();
  }

  // 3-6. images.posters
  const posters = raw.images?.posters;
  if (posters && posters.length > 0) {
    // 3. iso_639_1 == 'id'
    const posterId = posters.find((p) => p.iso_639_1 === 'id' && p.file_path && p.file_path.trim() !== '');
    if (posterId?.file_path) return posterId.file_path.trim();

    // 4. iso_639_1 == 'en'
    const posterEnImg = posters.find((p) => p.iso_639_1 === 'en' && p.file_path && p.file_path.trim() !== '');
    if (posterEnImg?.file_path) return posterEnImg.file_path.trim();

    // 5. iso_639_1 == null (gambar tanpa teks)
    const posterNull = posters.find((p) => p.iso_639_1 === null && p.file_path && p.file_path.trim() !== '');
    if (posterNull?.file_path) return posterNull.file_path.trim();

    // 6. elemen pertama apa pun yang valid
    const posterValid = posters.find((p) => p.file_path && p.file_path.trim() !== '');
    if (posterValid?.file_path) return posterValid.file_path.trim();
  }

  // 7. Khusus serial TV: poster_path dari musim pertama yang punya poster
  if ('seasons' in raw && Array.isArray(raw.seasons) && raw.seasons.length > 0) {
    for (const season of raw.seasons) {
      if (season.poster_path && season.poster_path.trim() !== '') {
        return season.poster_path.trim();
      }
    }
  }

  // 8. backdrop_path
  if (raw.backdrop_path && raw.backdrop_path.trim() !== '') {
    return raw.backdrop_path.trim();
  }

  // 9. Placeholder
  return null;
}

/**
 * Mengubah item mentah Movie TMDB menjadi ItemTontonan seragam.
 * Memanfaatkan pilihJudulLatin untuk memprioritaskan aksara Latin
 * dan pilihPosterItem untuk fallback poster bertingkat.
 */
export function adaptasiItemMovie(
  raw: RawMovieItem,
  judulEn?: string | null,
  posterEn?: string | null,
  backdropEn?: string | null
): ItemTontonan {
  const judul = pilihJudulLatin(raw.title, judulEn, raw.original_title);
  const posterTerpilih = pilihPosterItem(raw.poster_path, posterEn, raw.backdrop_path, backdropEn);
  return {
    id: raw.id,
    jenis: 'movie',
    judul,
    posterPath: getUrlPoster(posterTerpilih),
    tahun: ambilTahunDariTanggal(raw.release_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    popularitas: typeof raw.popularity === 'number' ? raw.popularity : 0,
  };
}

/**
 * Mengubah item mentah TV TMDB menjadi ItemTontonan seragam.
 * Memanfaatkan pilihJudulLatin untuk memprioritaskan aksara Latin
 * dan pilihPosterItem untuk fallback poster bertingkat.
 */
export function adaptasiItemTv(
  raw: RawTvItem,
  judulEn?: string | null,
  posterEn?: string | null,
  backdropEn?: string | null
): ItemTontonan {
  const judul = pilihJudulLatin(raw.name, judulEn, raw.original_name);
  const posterTerpilih = pilihPosterItem(raw.poster_path, posterEn, raw.backdrop_path, backdropEn);
  return {
    id: raw.id,
    jenis: 'tv',
    judul,
    posterPath: getUrlPoster(posterTerpilih),
    tahun: ambilTahunDariTanggal(raw.first_air_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    popularitas: typeof raw.popularity === 'number' ? raw.popularity : 0,
  };
}

/**
 * Mengubah item hasil Multi-Search TMDB menjadi ItemTontonan seragam.
 * Hanya memproses item dengan media_type 'movie' atau 'tv'. Mengembalikan null jika person atau tidak valid.
 */
export function adaptasiItemMulti(
  raw: RawMultiItem,
  judulEn?: string | null,
  posterEn?: string | null,
  backdropEn?: string | null
): ItemTontonan | null {
  const posterTerpilih = pilihPosterItem(raw.poster_path, posterEn, raw.backdrop_path, backdropEn);

  if (raw.media_type === 'movie') {
    const judul = pilihJudulLatin(raw.title, judulEn, raw.original_title);
    return {
      id: raw.id,
      jenis: 'movie',
      judul,
      posterPath: getUrlPoster(posterTerpilih),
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
      posterPath: getUrlPoster(posterTerpilih),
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
 * Mencari pembuat Serial TV dengan urutan prioritas:
 * a. created_by (label "Kreator")
 * b. crew (credits dan aggregate_credits digabungkan) dengan job:
 *    - Creator, Original Series Creator, Series Creator, Original Creator (label "Kreator")
 *    - Original Concept, Original Story, Novel, Characters, Story, Comic Book, Manga (label "Penulis Asli")
 * c. crew dengan job:
 *    - Director, Series Director (label "Sutradara")
 *    - Executive Producer (label "Produser Eksekutif")
 * d. production_companies atau networks (label "Studio" atau "Jaringan")
 * e. barulah "Data belum tersedia" (label "Kreator")
 *
 * Mengembalikan maksimal 3 nama unik yang telah diromanisasikan via pilihNamaLatin.
 */
export function cariPembuatSerialTv(
  raw: RawTvDetail,
  cacheMap?: Map<number, string>
): { nama: string; tipe: string; pembuatList: Pembuat[] } {
  // a. created_by
  if (raw.created_by && raw.created_by.length > 0) {
    const list: Pembuat[] = [];
    const idSet = new Set<number>();
    const namaSet = new Set<string>();

    for (const c of raw.created_by) {
      if (!c.name) continue;
      const namaLatin = pilihNamaLatin(c.name, c.id, raw.original_language, cacheMap);
      const namaKunci = namaLatin.toLowerCase();
      if (!idSet.has(c.id) && !namaSet.has(namaKunci)) {
        idSet.add(c.id);
        namaSet.add(namaKunci);
        list.push({ id: c.id, nama: namaLatin });
      }
    }

    if (list.length > 0) {
      const top3 = list.slice(0, 3);
      return {
        nama: top3.map((p) => p.nama).join(', '),
        tipe: 'Kreator',
        pembuatList: top3,
      };
    }
  }

  // Gabungkan seluruh crew dari credits.crew dan aggregate_credits.crew
  const semuaCrew: { id: number; name: string; job: string }[] = [];

  (raw.credits?.crew || []).forEach((c) => {
    if (c.name && c.job) {
      semuaCrew.push({ id: c.id, name: c.name, job: c.job.trim() });
    }
  });

  (raw.aggregate_credits?.crew || []).forEach((c) => {
    (c.jobs || []).forEach((j) => {
      if (c.name && j.job) {
        semuaCrew.push({ id: c.id, name: c.name, job: j.job.trim() });
      }
    });
  });

  // b. Kelompok job pembuat & penulis asli
  const jobsKreator = ['creator', 'original series creator', 'series creator', 'original creator'];
  const jobsPenulisAsli = [
    'novel',
    'original story',
    'characters',
    'original concept',
    'story',
    'comic book',
    'manga',
  ];

  // b1. Cek Kreator
  const listKreator: Pembuat[] = [];
  const idKreatorSet = new Set<number>();
  const namaKreatorSet = new Set<string>();

  for (const c of semuaCrew) {
    if (jobsKreator.includes(c.job.toLowerCase())) {
      const namaLatin = pilihNamaLatin(c.name, c.id, raw.original_language, cacheMap);
      const namaKunci = namaLatin.toLowerCase();
      if (!idKreatorSet.has(c.id) && !namaKreatorSet.has(namaKunci)) {
        idKreatorSet.add(c.id);
        namaKreatorSet.add(namaKunci);
        listKreator.push({ id: c.id, nama: namaLatin });
      }
    }
  }

  if (listKreator.length > 0) {
    const top3 = listKreator.slice(0, 3);
    return {
      nama: top3.map((p) => p.nama).join(', '),
      tipe: 'Kreator',
      pembuatList: top3,
    };
  }

  // b2. Cek Penulis Asli
  const listPenulisAsli: Pembuat[] = [];
  const idPenulisSet = new Set<number>();
  const namaPenulisSet = new Set<string>();

  for (const c of semuaCrew) {
    if (jobsPenulisAsli.includes(c.job.toLowerCase())) {
      const namaLatin = pilihNamaLatin(c.name, c.id, raw.original_language, cacheMap);
      const namaKunci = namaLatin.toLowerCase();
      if (!idPenulisSet.has(c.id) && !namaPenulisSet.has(namaKunci)) {
        idPenulisSet.add(c.id);
        namaPenulisSet.add(namaKunci);
        listPenulisAsli.push({ id: c.id, nama: namaLatin });
      }
    }
  }

  if (listPenulisAsli.length > 0) {
    const top3 = listPenulisAsli.slice(0, 3);
    return {
      nama: top3.map((p) => p.nama).join(', '),
      tipe: 'Penulis Asli',
      pembuatList: top3,
    };
  }

  // c1. Director / Series Director (label "Sutradara")
  const listSutradara: Pembuat[] = [];
  const idSutradaraSet = new Set<number>();
  const namaSutradaraSet = new Set<string>();

  for (const c of semuaCrew) {
    if (['director', 'series director'].includes(c.job.toLowerCase())) {
      const namaLatin = pilihNamaLatin(c.name, c.id, raw.original_language, cacheMap);
      const namaKunci = namaLatin.toLowerCase();
      if (!idSutradaraSet.has(c.id) && !namaSutradaraSet.has(namaKunci)) {
        idSutradaraSet.add(c.id);
        namaSutradaraSet.add(namaKunci);
        listSutradara.push({ id: c.id, nama: namaLatin });
      }
    }
  }

  if (listSutradara.length > 0) {
    const top3 = listSutradara.slice(0, 3);
    return {
      nama: top3.map((p) => p.nama).join(', '),
      tipe: 'Sutradara',
      pembuatList: top3,
    };
  }

  // c2. Executive Producer (label "Produser Eksekutif")
  const listProduser: Pembuat[] = [];
  const idProduserSet = new Set<number>();
  const namaProduserSet = new Set<string>();

  for (const c of semuaCrew) {
    if (c.job.toLowerCase() === 'executive producer') {
      const namaLatin = pilihNamaLatin(c.name, c.id, raw.original_language, cacheMap);
      const namaKunci = namaLatin.toLowerCase();
      if (!idProduserSet.has(c.id) && !namaProduserSet.has(namaKunci)) {
        idProduserSet.add(c.id);
        namaProduserSet.add(namaKunci);
        listProduser.push({ id: c.id, nama: namaLatin });
      }
    }
  }

  if (listProduser.length > 0) {
    const top3 = listProduser.slice(0, 3);
    return {
      nama: top3.map((p) => p.nama).join(', '),
      tipe: 'Produser Eksekutif',
      pembuatList: top3,
    };
  }

  // d. production_companies atau networks
  if (raw.production_companies && raw.production_companies.length > 0) {
    const top3 = raw.production_companies.slice(0, 3).map((c) => c.name).join(', ');
    return { nama: top3, tipe: 'Studio', pembuatList: [] };
  }

  if (raw.networks && raw.networks.length > 0) {
    const top3 = raw.networks.slice(0, 3).map((n) => n.name).join(', ');
    return { nama: top3, tipe: 'Jaringan', pembuatList: [] };
  }

  // e. Fallback: Data belum tersedia
  return { nama: TEKS_KOSONG, tipe: 'Kreator', pembuatList: [] };
}

/**
 * Mencari pembuat Film dengan urutan prioritas:
 * 1. Director (label "Sutradara")
 * 2. Writer / Screenplay / Story / Original Story / Novel / Characters (label "Penulis")
 * 3. production_companies (label "Studio")
 * 4. barulah "Data belum tersedia" (label "Sutradara")
 *
 * Mengembalikan maksimal 3 nama unik yang telah diromanisasikan via pilihNamaLatin.
 */
export function cariPembuatFilm(
  raw: RawMovieDetail,
  cacheMap?: Map<number, string>
): { nama: string; tipe: string; pembuatList: Pembuat[] } {
  const crew = raw.credits?.crew || [];

  // 1. Sutradara (Director)
  const listSutradara: Pembuat[] = [];
  const idSutradaraSet = new Set<number>();
  const namaSutradaraSet = new Set<string>();

  for (const kru of crew) {
    if (kru.job && kru.job.toLowerCase() === 'director') {
      const namaLatin = pilihNamaLatin(kru.name, kru.id, raw.original_language, cacheMap);
      const namaKunci = namaLatin.toLowerCase();
      if (!idSutradaraSet.has(kru.id) && !namaSutradaraSet.has(namaKunci)) {
        idSutradaraSet.add(kru.id);
        namaSutradaraSet.add(namaKunci);
        listSutradara.push({ id: kru.id, nama: namaLatin });
      }
    }
  }

  if (listSutradara.length > 0) {
    const top3 = listSutradara.slice(0, 3);
    return {
      nama: top3.map((p) => p.nama).join(', '),
      tipe: 'Sutradara',
      pembuatList: top3,
    };
  }

  // 2. Penulis (Writer / Screenplay / Story / Novel / Characters)
  const writerJobs = ['writer', 'screenplay', 'story', 'original story', 'novel', 'characters'];
  const listPenulis: Pembuat[] = [];
  const idPenulisSet = new Set<number>();
  const namaPenulisSet = new Set<string>();

  for (const kru of crew) {
    if (kru.job && writerJobs.includes(kru.job.toLowerCase())) {
      const namaLatin = pilihNamaLatin(kru.name, kru.id, raw.original_language, cacheMap);
      const namaKunci = namaLatin.toLowerCase();
      if (!idPenulisSet.has(kru.id) && !namaPenulisSet.has(namaKunci)) {
        idPenulisSet.add(kru.id);
        namaPenulisSet.add(namaKunci);
        listPenulis.push({ id: kru.id, nama: namaLatin });
      }
    }
  }

  if (listPenulis.length > 0) {
    const top3 = listPenulis.slice(0, 3);
    return {
      nama: top3.map((p) => p.nama).join(', '),
      tipe: 'Penulis',
      pembuatList: top3,
    };
  }

  // 3. Studio (production_companies)
  if (raw.production_companies && raw.production_companies.length > 0) {
    const top3 = raw.production_companies.slice(0, 3).map((c) => c.name).join(', ');
    return { nama: top3, tipe: 'Studio', pembuatList: [] };
  }

  // 4. Fallback: Data belum tersedia
  return { nama: TEKS_KOSONG, tipe: 'Sutradara', pembuatList: [] };
}

/**
 * Mengubah rincian lengkap film (Movie) menjadi DetailTontonan seragam.
 * Menerima parameter opsional fallbackOverviewEn, judulEn, dan cacheMap alias Latin person.
 */
export function adaptasiDetailMovie(
  raw: RawMovieDetail,
  fallbackOverviewEn?: string | null,
  judulEn?: string | null,
  cacheMap?: Map<number, string>,
  posterEn?: string | null
): DetailTontonan {
  // Ambil sutradara atau pembuat film sesuai hierarki prioritas
  const { nama: sutradaraNama, tipe: tipePembuat, pembuatList } = cariPembuatFilm(raw, cacheMap);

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

  // Tentukan poster terbaik sesuai hierarki fallback bertingkat
  const posterPath = getUrlPoster(pilihPosterDetail(raw, posterEn));

  return {
    id: raw.id,
    jenis: 'movie',
    judul,
    judulAsli: raw.original_title?.trim() || null,
    posterPath,
    tahun: ambilTahunDariTanggal(raw.release_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    sinopsis,
    catatanSinopsis,
    durasi: durasiTeks,
    sutradaraAtauKreator: sutradaraNama,
    tipePembuat,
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
 * Menerima parameter opsional fallbackOverviewEn, judulEn, cacheMap alias Latin person, dan posterEn.
 */
export function adaptasiDetailTv(
  raw: RawTvDetail,
  fallbackOverviewEn?: string | null,
  judulEn?: string | null,
  cacheMap?: Map<number, string>,
  posterEn?: string | null
): DetailTontonan {
  // Ambil kreator/sutradara serial sesuai hierarki prioritas
  const { nama: kreatorNama, tipe: tipePembuat, pembuatList } = cariPembuatSerialTv(raw, cacheMap);

  // Menghitung durasi serial TV: episode_run_time -> last_episode_to_air.runtime -> next_episode_to_air.runtime
  let durasiTeks = TEKS_KOSONG;
  if (raw.episode_run_time && raw.episode_run_time.length > 0 && raw.episode_run_time[0] > 0) {
    durasiTeks = `${raw.episode_run_time[0]} Menit / Episode`;
  } else if (raw.last_episode_to_air?.runtime && raw.last_episode_to_air.runtime > 0) {
    durasiTeks = `${raw.last_episode_to_air.runtime} Menit / Episode`;
  } else if (raw.next_episode_to_air?.runtime && raw.next_episode_to_air.runtime > 0) {
    durasiTeks = `${raw.next_episode_to_air.runtime} Menit / Episode`;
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

  // Tentukan poster terbaik sesuai hierarki fallback bertingkat
  const posterPath = getUrlPoster(pilihPosterDetail(raw, posterEn));

  return {
    id: raw.id,
    jenis: 'tv',
    judul,
    judulAsli: raw.original_name?.trim() || null,
    posterPath,
    tahun: ambilTahunDariTanggal(raw.first_air_date),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    sinopsis,
    catatanSinopsis,
    durasi: durasiTeks,
    sutradaraAtauKreator: kreatorNama,
    tipePembuat,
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

