// src/app/genre/[jenis]/[id].tsx
// Rute Eksplorasi Genre (/genre/:jenis/:id):
// 1. Kontrol urutan: A-Z, Z-A, Tahun Rilis (Terbaru).
// 2. Tombol Acak: Mengambil nomor halaman acak (hingga 500), memilih judul acak, lalu menavigasi ke /detail/:jenis/:id.
// 3. Filter tahun rilis (Semua Tahun, 2026, 2025, 2024, dst.).
// 4. Pengelompokan per tahun lebih dulu, lalu urutan A-Z/Z-A/Tahun diterapkan di dalam tiap kelompok tahun.
//    Bila filter tahun tertentu dipilih, hanya ada satu kelompok tahun yang tampil.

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
import { GridResponsif } from '@/components/GridResponsif';
import { StatusTampilan } from '@/components/StatusTampilan';
import { FONT, LAYOUT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { ambilTontonanAcak, ambilTontonanGenre } from '@/services/tmdbApi';
import { ItemTontonan, JenisTontonan, UrutanFilter } from '@/types/tmdb';

export default function LayarEksplorasiGenre() {
  const { jenis, id, nama } = useLocalSearchParams<{
    jenis: JenisTontonan;
    id: string;
    nama?: string;
  }>();

  const router = useRouter();

  // State filter & urutan
  const [urutanAktif, setUrutanAktif] = useState<UrutanFilter>('tahun');
  const [tahunAktif, setTahunAktif] = useState<string>('semua');

  // State data tontonan mentah dari TMDB
  const [daftarItem, setDaftarItem] = useState<ItemTontonan[]>([]);
  const [loading, setLoading] = useState(true);
  const [pesanError, setPesanError] = useState<string | null>(null);

  // State tombol acak
  const [loadingAcak, setLoadingAcak] = useState(false);

  // Memuat data discover genre dari TMDB
  const muatDataGenre = useCallback(async () => {
    if (!jenis || !id) return;
    setLoading(true);
    setPesanError(null);
    try {
      const hasil = await ambilTontonanGenre(jenis, id, tahunAktif);
      setDaftarItem(hasil.items);
    } catch (err) {
      setPesanError(err instanceof Error ? err.message : 'Gagal memuat tontonan pada genre ini.');
    } finally {
      setLoading(false);
    }
  }, [jenis, id, tahunAktif]);

  useEffect(() => {
    muatDataGenre();
  }, [muatDataGenre]);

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
    if (!jenis || !id) return;
    setLoadingAcak(true);
    try {
      const itemAcak = await ambilTontonanAcak(jenis, id, tahunAktif);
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

  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={styles.wadahScroll}
    >
      <View style={[styles.kontenTengah, { maxWidth: LAYOUT.lebarMaksWeb }]}>
        {/* Tombol Kembali */}
        <Pressable
          style={({ pressed }) => [styles.tombolKembali, pressed && styles.ditekan]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color={WARNA.teksUtama} />
          <Text style={styles.teksKembali}>Kembali</Text>
        </Pressable>

        {/* Judul Layar Genre */}
        <View style={styles.headerArea}>
          <Text style={styles.judulLayar}>
            Genre: {nama || 'Tontonan Pilihan'}
          </Text>
          <Text style={styles.subjudulLayar}>
            Kategori {jenis === 'movie' ? 'Film Layar Lebar' : 'Serial TV'}
          </Text>
        </View>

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
            onCobaLagi={muatDataGenre}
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
  },
  teksKembali: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  headerArea: {
    marginBottom: SPASI.m,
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
