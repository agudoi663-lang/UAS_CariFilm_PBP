// src/app/genre/[jenis]/[id].tsx
// Rute Eksplorasi Genre (/genre/:jenis/:id):
// 1. Menentukan judul dan menandai genre terpilih langsung dari daftar genre resmi TMDB (/genre/{jenis}/list, id-ID)
//    berdasarkan ID rute (parameter query nama hanya dipakai sebagai cadangan bila ID tidak ada di daftar).
// 2. Menampilkan pintasan daftar genre sesuai jenis (Film / Serial TV) yang otomatis tergulir ke genre aktif.
// 3. Kontrol urutan (A-Z, Z-A, Tahun), filter tahun rilis, pengelompokan per tahun, dan tombol Tontonan Acak.
// 4. Tombol Kembali menggunakan router.canGoBack() untuk pulang ke detail/asal, atau ke beranda bila tanpa riwayat.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarisFilterGenre } from '@/components/BarisFilterGenre';
import { DaftarGenrePintasan, getDaftarGenreFallback } from '@/components/DaftarGenrePintasan';
import { GridResponsif } from '@/components/GridResponsif';
import { StatusTampilan } from '@/components/StatusTampilan';
import { FONT, LAYOUT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { ambilDaftarGenre, ambilTontonanAcak, ambilTontonanGenre } from '@/services/tmdbApi';
import { Genre, ItemTontonan, JenisTontonan, UrutanFilter } from '@/types/tmdb';

export default function LayarEksplorasiGenre() {
  const { jenis, id, nama } = useLocalSearchParams<{
    jenis: string;
    id: string;
    nama?: string;
  }>();

  const router = useRouter();

  // Pastikan jenis selalu salah satu dari 'movie' atau 'tv' agar daftar genre film dan TV tidak pernah tertukar
  const jenisValid: JenisTontonan = jenis === 'tv' ? 'tv' : 'movie';
  const idNumerik = Number(id);
  const idValid = Number.isInteger(idNumerik) && idNumerik > 0 ? idNumerik : undefined;

  // State daftar genre resmi dari /genre/{jenis}/list (id-ID)
  const [daftarGenreResmi, setDaftarGenreResmi] = useState<Genre[]>([]);

  // State filter & urutan
  const [urutanAktif, setUrutanAktif] = useState<UrutanFilter>('tahun');
  const [tahunAktif, setTahunAktif] = useState<string>('semua');

  // State data tontonan mentah dari TMDB
  const [daftarItem, setDaftarItem] = useState<ItemTontonan[]>([]);
  const [loading, setLoading] = useState(true);
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [percobaanUlang, setPercobaanUlang] = useState(0);

  // State tombol acak
  const [loadingAcak, setLoadingAcak] = useState(false);

  // Ambil daftar genre resmi TMDB (id-ID) sesuai jenis rute agar judul & chip aktif akurat walau halaman di-refresh
  useEffect(() => {
    let aktif = true;
    const controller = new AbortController();
    setDaftarGenreResmi([]);

    async function muatDaftarGenreResmi() {
      try {
        const data = await ambilDaftarGenre(jenisValid, controller.signal);
        if (aktif && data.length > 0) {
          setDaftarGenreResmi(data);
        }
      } catch {
        // Biarkan kosong agar memakai daftar cadangan untuk jenis terkait tanpa menghentikan halaman
      }
    }

    muatDaftarGenreResmi();

    return () => {
      aktif = false;
      controller.abort();
    };
  }, [jenisValid]);

  const daftarGenreTampil = useMemo(
    () => (daftarGenreResmi.length > 0 ? daftarGenreResmi : getDaftarGenreFallback(jenisValid)),
    [daftarGenreResmi, jenisValid]
  );

  // Cari genre berdasarkan ID dari daftar TMDB (parameter nama hanya menjadi cadangan bila ID tidak ada di daftar)
  const genreTerpilih = useMemo(
    () => (idValid !== undefined ? daftarGenreTampil.find((g) => g.id === idValid) : undefined),
    [daftarGenreTampil, idValid]
  );

  const judulGenre = genreTerpilih?.nama || nama?.trim() || 'Tontonan Pilihan';

  // Memuat data discover genre dari TMDB dengan AbortController untuk mencegah race condition saat ganti genre cepat
  useEffect(() => {
    if (!id) return;
    let aktif = true;
    const controller = new AbortController();

    async function muatDataGenre() {
      setLoading(true);
      setPesanError(null);
      try {
        const hasil = await ambilTontonanGenre(jenisValid, id, tahunAktif, controller.signal);
        if (aktif) {
          setDaftarItem(hasil.items);
          setLoading(false);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (aktif) {
          setPesanError(err instanceof Error ? err.message : 'Gagal memuat tontonan pada genre ini.');
          setLoading(false);
        }
      }
    }

    muatDataGenre();

    return () => {
      aktif = false;
      controller.abort();
    };
  }, [jenisValid, id, tahunAktif, percobaanUlang]);

  // Logika Pengelompokan per Tahun Lebih Dulu, lalu Pengurutan di Dalam Tiap Kelompok
  // Sesuai aturan wajib tambahan poin 3
  const kelompokPerTahun = useMemo(() => {
    // 1. Buat wadah map: tahun -> daftar item
    const kelompokMap: Record<string, ItemTontonan[]> = {};

    daftarItem.forEach((item) => {
      const tahunLabel = item.tahun && item.tahun !== 'Data belum tersedia' ? item.tahun : 'Tahun Lainnya';
      if (!kelompokMap[tahunLabel]) {
        kelompokMap[tahunLabel] = [];
      }
      kelompokMap[tahunLabel].push(item);
    });

    // 2. Dapatkan daftar kunci tahun dan urutkan tahun (terbaru ke terlama)
    const daftarTahunKunci = Object.keys(kelompokMap).sort((a, b) => {
      if (a === 'Tahun Lainnya') return 1;
      if (b === 'Tahun Lainnya') return -1;
      return Number(b) - Number(a);
    });

    // 3. Terapkan urutan (A-Z, Z-A, atau Tahun/Rating) di DALAM tiap kelompok tahun
    return daftarTahunKunci.map((th) => {
      const itemDalamTahun = [...kelompokMap[th]];

      if (urutanAktif === 'a-z') {
        itemDalamTahun.sort((a, b) => a.judul.localeCompare(b.judul, 'id'));
      } else if (urutanAktif === 'z-a') {
        itemDalamTahun.sort((a, b) => b.judul.localeCompare(a.judul, 'id'));
      } else {
        // 'tahun': pertahankan urutan popularitas/rating bawaan
        itemDalamTahun.sort((a, b) => b.rating - a.rating);
      }

      return {
        tahun: th,
        labelKelompok: th === 'Tahun Lainnya' ? 'Kelompok Lainnya' : `Kelompok Tahun ${th}`,
        items: itemDalamTahun,
      };
    });
  }, [daftarItem, urutanAktif]);

  // Menangani aksi tombol Acak (US-05)
  const handleAksiAcak = async () => {
    if (!id) return;
    setLoadingAcak(true);
    try {
      const itemAcak = await ambilTontonanAcak(jenisValid, id, tahunAktif);
      // Langsung arahkan pengguna ke rute detail item yang terpilih secara acak
      router.push({
        pathname: '/detail/[jenis]/[id]',
        params: { jenis: itemAcak.jenis, id: String(itemAcak.id) },
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengacak tontonan.');
    } finally {
      setLoadingAcak(false);
    }
  };

  // Mengganti genre aktif di dalam halaman eksplorasi menggunakan replace
  // agar tombol Kembali / browser Back tetap membawa pengguna pulang ke halaman detail sebelumnya
  const handlePilihGenreLain = useCallback(
    (genre: Genre, jenisDipilih: JenisTontonan) => {
      router.replace({
        pathname: '/genre/[jenis]/[id]',
        params: { jenis: jenisDipilih, id: String(genre.id), nama: genre.nama },
      });
    },
    [router]
  );

  // Kembali ke halaman sebelumnya (misal detail) bila ada riwayat; jika halaman dibuka langsung, menuju beranda
  const handleKembali = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={styles.wadahScroll}
    >
      <View style={[styles.kontenTengah, { maxWidth: LAYOUT.lebarMaksWeb }]}>
        {/* Tombol Kembali */}
        <Pressable
          style={({ pressed }) => [styles.tombolKembali, pressed && styles.ditekan]}
          onPress={handleKembali}
        >
          <Ionicons name="arrow-back" size={20} color={WARNA.teksUtama} />
          <Text style={styles.teksKembali}>Kembali</Text>
        </Pressable>

        {/* Judul Layar Genre */}
        <View style={styles.headerArea}>
          <Text style={styles.judulLayar}>
            Genre: {judulGenre}
          </Text>
          <Text style={styles.subjudulLayar}>
            Kategori {jenisValid === 'movie' ? 'Film Layar Lebar' : 'Serial TV'}
          </Text>
        </View>

        {/* Baris Pilihan Genre (Menandai & Menggulir Otomatis ke Genre Terpilih) */}
        <DaftarGenrePintasan
          jenisAktif={jenisValid}
          genreAktifId={genreTerpilih ? genreTerpilih.id : undefined}
          sembunyikanSaklarJenis
          daftarGenreEksternal={daftarGenreTampil}
          onPilihGenre={handlePilihGenreLain}
          judulBagian={jenisValid === 'movie' ? 'Daftar Genre Film' : 'Daftar Genre Serial TV'}
        />

        {/* Komponen Baris Kontrol Filter, Urutan, dan Tombol Acak */}
        <BarisFilterGenre
          urutanAktif={urutanAktif}
          onPilihUrutan={setUrutanAktif}
          tahunAktif={tahunAktif}
          onPilihTahun={setTahunAktif}
          onAcak={handleAksiAcak}
          loadingAcak={loadingAcak}
        />

        {/* Konten Pengelompokan & Grid */}
        {loading ? (
          <StatusTampilan tipe="loading" pesan="Memuat koleksi genre..." />
        ) : pesanError ? (
          <StatusTampilan
            tipe="error"
            pesan={pesanError}
            onCobaLagi={() => setPercobaanUlang((c) => c + 1)}
          />
        ) : kelompokPerTahun.length === 0 ? (
          <StatusTampilan
            tipe="empty"
            pesan="Tidak ada tontonan yang cocok dengan filter tahun dan genre ini."
          />
        ) : (
          <View style={styles.wadahKelompok}>
            {kelompokPerTahun.map((kelompok) => (
              <View key={kelompok.tahun} style={styles.seksiKelompokTahun}>
                {/* Header Kelompok Tahun */}
                <View style={styles.barisHeaderKelompok}>
                  <View style={styles.titikAksen} />
                  <Text style={styles.judulKelompok}>{kelompok.labelKelompok}</Text>
                  <Text style={styles.jumlahKelompok}>
                    ({kelompok.items.length} tontonan)
                  </Text>
                </View>

                {/* Grid Responsif Kartu Tontonan di Dalam Kelompok */}
                <GridResponsif items={kelompok.items} />
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  layar: {
    flex: 1,
    backgroundColor: WARNA.latar,
  },
  wadahScroll: {
    alignItems: 'center',
    paddingHorizontal: SPASI.m,
    paddingTop: SPASI.m,
    paddingBottom: SPASI.xl * 2,
  },
  kontenTengah: {
    width: '100%',
  },
  tombolKembali: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
    marginBottom: SPASI.m,
    alignSelf: 'flex-start',
    backgroundColor: WARNA.kartu,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
    borderColor: WARNA.garisTepi,
    cursor: 'pointer',
  },
  teksKembali: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  headerArea: {
    marginBottom: SPASI.s,
  },
  judulLayar: {
    fontFamily: FONT.bold,
    fontSize: UKURAN_FONT.judulHalaman,
    color: WARNA.teksUtama,
    marginBottom: 4,
  },
  subjudulLayar: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
  },
  wadahKelompok: {
    width: '100%',
    gap: SPASI.xl,
  },
  seksiKelompokTahun: {
    width: '100%',
  },
  barisHeaderKelompok: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
    marginBottom: SPASI.m,
    paddingBottom: SPASI.s,
    borderBottomWidth: 1,
    borderBottomColor: WARNA.garisTepi,
  },
  titikAksen: {
    width: 6,
    height: 18,
    backgroundColor: WARNA.aksen,
    borderRadius: 3,
  },
  judulKelompok: {
    fontFamily: FONT.bold,
    fontSize: UKURAN_FONT.judulBagian,
    color: WARNA.teksUtama,
  },
  jumlahKelompok: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
  },
  ditekan: {
    opacity: 0.8,
  },
});
