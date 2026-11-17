// src/app/search.tsx
// Rute Hasil Pencarian (/search):
// Menampilkan kolom pencarian mandiri dengan jeda ketik (debounce 400 ms) dan riwayat pencarian lokal.
// Riwayat pencarian tersimpan di AsyncStorage (maksimal 50 entri) dan mengambang di bawah kolom input.
// Mendukung tombol Escape di web, pencegahan race-condition blur/click, dan pencarian instan dari saran riwayat.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { GridResponsif } from '@/components/GridResponsif';
import { StatusTampilan } from '@/components/StatusTampilan';
import { FONT, LAYOUT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { useDebounce } from '@/hooks/useDebounce';
import { useRiwayatPencarian } from '@/hooks/useRiwayatPencarian';
import { cariMulti } from '@/services/tmdbApi';
import { ItemTontonan } from '@/types/tmdb';

/**
 * Menormalkan teks dengan menghapus aksen/tanda diakritik dan mengubah ke huruf kecil.
 * Memastikan pencarian riwayat tidak membedakan huruf besar/kecil maupun aksen (misal "Pokémon" cocok dengan "pokemon").
 */
function normalisasiTeks(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function LayarPencarian() {
  const { q } = useLocalSearchParams<{ q?: string }>();

  // State teks pencarian langsung & debounced
  const [inputTeks, setInputTeks] = useState(q || '');
  const queryDebounced = useDebounce(inputTeks, 400);

  // Hook pengelola riwayat pencarian lokal
  const {
    riwayat,
    tambahRiwayat,
    hapusRiwayat,
    bersihkanSemuaRiwayat,
  } = useRiwayatPencarian();

  // State fokus kotak pencarian untuk menampilkan dropdown riwayat
  const [kotakFokus, setKotakFokus] = useState(false);

  // Ref penundaan blur untuk mencegah hilangnya klik pada baris riwayat sebelum event onPress terbaca
  const timeoutBlurRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sinkronkan param q dari URL jika berubah
  useEffect(() => {
    if (q) {
      setInputTeks((prev) => (prev !== q ? q : prev));
    }
  }, [q]);

  // State data hasil & status UI
  const [hasil, setHasil] = useState<ItemTontonan[]>([]);
  const [loading, setLoading] = useState(false);
  const [pesanError, setPesanError] = useState<string | null>(null);

  // Ref controller untuk membatalkan request lama saat user mengetik cepat (anti-race-condition)
  const abortControllerRef = useRef<AbortController | null>(null);

  const eksekusiPencarian = useCallback(async (kataKunci: string) => {
    const kueri = kataKunci.trim();
    if (!kueri) {
      setHasil([]);
      setLoading(false);
      setPesanError(null);
      return;
    }

    // Batalkan request sebelumnya jika masih berjalan
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setPesanError(null);

    try {
      const data = await cariMulti(kueri, 1, controller.signal);
      setHasil(data);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Request dibatalkan karena kueri baru, abaikan
        return;
      }
      setPesanError(err instanceof Error ? err.message : 'Terjadi kegagalan saat mencari data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    eksekusiPencarian(queryDebounced);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [queryDebounced, eksekusiPencarian]);

  // Listener tombol Escape di browser Web untuk menutup dropdown riwayat
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const tanganiKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setKotakFokus(false);
      }
    };

    window.addEventListener('keydown', tanganiKeyDown);
    return () => {
      window.removeEventListener('keydown', tanganiKeyDown);
    };
  }, []);

  // Membersihkan timer blur jika komponen unmount
  useEffect(() => {
    return () => {
      if (timeoutBlurRef.current) {
        clearTimeout(timeoutBlurRef.current);
      }
    };
  }, []);

  // Membatalkan timer penundaan blur
  const batalkanBlurTimeout = useCallback(() => {
    if (timeoutBlurRef.current) {
      clearTimeout(timeoutBlurRef.current);
      timeoutBlurRef.current = null;
    }
  }, []);

  const handleFocus = useCallback(() => {
    batalkanBlurTimeout();
    setKotakFokus(true);
  }, [batalkanBlurTimeout]);

  const handleBlur = useCallback(() => {
    batalkanBlurTimeout();
    // Penundaan 200 ms agar event onPress / tombol hapus sempat tereksekusi sebelum dropdown tertutup
    timeoutBlurRef.current = setTimeout(() => {
      setKotakFokus(false);
    }, 200);
  }, [batalkanBlurTimeout]);

  // Aksi saat pengguna menekan tombol Enter/Cari pada keyboard atau ikon cari
  const handleSubmitPencarian = useCallback(() => {
    batalkanBlurTimeout();
    const kueri = inputTeks.trim();
    if (kueri.length >= 2) {
      tambahRiwayat(kueri);
    }
    setKotakFokus(false);
    eksekusiPencarian(kueri);
  }, [batalkanBlurTimeout, inputTeks, tambahRiwayat, eksekusiPencarian]);

  // Aksi saat pengguna memilih salah satu baris riwayat
  const handlePilihRiwayat = useCallback((kata: string) => {
    batalkanBlurTimeout();
    setInputTeks(kata);
    tambahRiwayat(kata);
    setKotakFokus(false);
    eksekusiPencarian(kata);
  }, [batalkanBlurTimeout, tambahRiwayat, eksekusiPencarian]);

  // Aksi saat pengguna menekan tombol silang "x" pada salah satu baris riwayat
  const handleHapusSatuRiwayat = useCallback((kata: string) => {
    batalkanBlurTimeout();
    hapusRiwayat(kata);
  }, [batalkanBlurTimeout, hapusRiwayat]);

  // Aksi saat pengguna menekan "Hapus semua"
  const handleHapusSemuaRiwayat = useCallback(() => {
    batalkanBlurTimeout();
    bersihkanSemuaRiwayat();
    setKotakFokus(false);
  }, [batalkanBlurTimeout, bersihkanSemuaRiwayat]);

  // Aksi saat pengguna mengklik salah satu kartu hasil pencarian
  const handleKlikHasilPencarian = useCallback(() => {
    const kueri = inputTeks.trim();
    if (kueri.length >= 2) {
      tambahRiwayat(kueri);
    }
  }, [inputTeks, tambahRiwayat]);

  // Penentuan daftar riwayat yang relevan:
  // 1. Kotak kosong: tampilkan maksimal 6 riwayat terbaru
  // 2. Kotak berisi: filter seluruh 50 riwayat yang memuat teks ketikan (case & accent-insensitive), maksimal 6
  const kueriKosong = inputTeks.trim() === '';
  const riwayatDitampilkan: string[] = kueriKosong
    ? riwayat.slice(0, 6)
    : riwayat
        .filter((item) => normalisasiTeks(item).includes(normalisasiTeks(inputTeks)))
        .slice(0, 6);

  // Dropdown hanya ditampilkan saat kotak difokuskan dan ada item riwayat yang cocok
  const tampilkanDropdown = kotakFokus && riwayatDitampilkan.length > 0;

  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={styles.wadahScroll}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.kontenTengah, { maxWidth: LAYOUT.lebarMaksWeb }]}>
        {/* Header Layar Pencarian */}
        <View style={styles.headerArea}>
          <Text style={styles.judulLayar}>Pencarian Tontonan</Text>
          <Text style={styles.deskripsiLayar}>
            Cari film layar lebar atau serial TV berdasarkan judul.
          </Text>

          {/* Wadah Kotak Input dan Dropdown Riwayat Mengambang */}
          <View style={styles.wadahPencarianArea}>
            <View style={styles.kotakInput}>
              <Pressable onPress={handleSubmitPencarian} hitSlop={SPASI.s}>
                <Ionicons name="search" size={20} color={WARNA.teksSekunder} style={styles.ikonInput} />
              </Pressable>
              <TextInput
                style={styles.inputField}
                placeholder="Ketik judul yang ingin dicari..."
                placeholderTextColor={WARNA.teksSekunder}
                value={inputTeks}
                onChangeText={setInputTeks}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onSubmitEditing={handleSubmitPencarian}
                onKeyPress={(e) => {
                  if (e.nativeEvent.key === 'Escape') {
                    setKotakFokus(false);
                  }
                }}
                autoFocus={!q}
                returnKeyType="search"
              />
              {inputTeks.length > 0 && (
                <Pressable
                  onPress={() => {
                    setInputTeks('');
                    setKotakFokus(true);
                  }}
                  style={styles.tombolBersihkan}
                >
                  <Ionicons name="close-circle" size={20} color={WARNA.teksSekunder} />
                </Pressable>
              )}
            </View>

            {/* Dropdown Riwayat Pencarian Mengambang */}
            {tampilkanDropdown && (
              <View style={styles.dropdownRiwayat}>
                {/* Header saat kotak pencarian kosong: Judul kecil & Tautan "Hapus semua" */}
                {kueriKosong && (
                  <View style={styles.headerRiwayat}>
                    <Text style={styles.judulRiwayat}>Pencarian terakhir</Text>
                    <Pressable
                      onPressIn={batalkanBlurTimeout}
                      onPress={handleHapusSemuaRiwayat}
                      hitSlop={SPASI.s}
                    >
                      <Text style={styles.teksHapusSemua}>Hapus semua</Text>
                    </Pressable>
                  </View>
                )}

                {/* Daftar Baris Riwayat */}
                {riwayatDitampilkan.map((kata) => (
                  <View key={kata} style={styles.barisRiwayatWadah}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.areaTeksRiwayat,
                        pressed && styles.barisRiwayatDitekan,
                      ]}
                      onPressIn={batalkanBlurTimeout}
                      onPress={() => handlePilihRiwayat(kata)}
                    >
                      <Ionicons
                        name="time-outline"
                        size={16}
                        color={WARNA.teksSekunder}
                        style={styles.ikonRiwayat}
                      />
                      <Text style={styles.teksRiwayat} numberOfLines={1}>
                        {kata}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [
                        styles.tombolHapusSatu,
                        pressed && styles.tombolHapusSatuDitekan,
                      ]}
                      onPressIn={batalkanBlurTimeout}
                      onPress={() => handleHapusSatuRiwayat(kata)}
                      hitSlop={SPASI.s}
                      accessibilityLabel={`Hapus ${kata} dari riwayat`}
                    >
                      <Ionicons name="close" size={16} color={WARNA.teksSekunder} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Status Hasil Pencarian */}
        {loading ? (
          <StatusTampilan tipe="loading" pesan="Mencari tontonan..." />
        ) : pesanError ? (
          <StatusTampilan
            tipe="error"
            pesan={pesanError}
            onCobaLagi={() => eksekusiPencarian(queryDebounced)}
          />
        ) : queryDebounced.trim() === '' ? (
          <StatusTampilan
            tipe="empty"
            pesan="Ketik judul film atau serial pada kolom di atas untuk mulai mencari."
          />
        ) : hasil.length === 0 ? (
          <StatusTampilan
            tipe="empty"
            pesan={`Tidak ada film atau serial TV yang cocok dengan "${queryDebounced}". Coba kata kunci lain.`}
          />
        ) : (
          <View style={styles.wadahHasil}>
            <Text style={styles.teksJumlahHasil}>
              {`Ditemukan ${hasil.length} hasil untuk "${queryDebounced}"`}
            </Text>
            <GridResponsif items={hasil} onItemPress={handleKlikHasilPencarian} />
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
    paddingTop: SPASI.l,
    paddingBottom: SPASI.xl * 2,
  },
  kontenTengah: {
    width: '100%',
  },
  headerArea: {
    marginBottom: SPASI.l,
    zIndex: 100,
  },
  judulLayar: {
    fontFamily: FONT.bold,
    fontSize: UKURAN_FONT.judulHalaman,
    color: WARNA.teksUtama,
    marginBottom: SPASI.s,
  },
  deskripsiLayar: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    marginBottom: SPASI.m,
  },
  wadahPencarianArea: {
    position: 'relative',
    zIndex: 100,
    width: '100%',
  },
  kotakInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kapsul,
    paddingHorizontal: SPASI.m,
    height: 52,
  },
  ikonInput: {
    marginRight: SPASI.s,
  },
  inputField: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
    height: '100%',
    paddingVertical: 0,
  },
  tombolBersihkan: {
    padding: SPASI.s,
  },
  dropdownRiwayat: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: SPASI.s,
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kartu,
    paddingVertical: SPASI.s,
    zIndex: 100,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  headerRiwayat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPASI.m,
    paddingVertical: SPASI.s,
    borderBottomWidth: 1,
    borderBottomColor: WARNA.garisTepi,
    marginBottom: SPASI.s / 2,
  },
  judulRiwayat: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
  },
  teksHapusSemua: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.aksen,
  },
  barisRiwayatWadah: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPASI.s,
  },
  areaTeksRiwayat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.s,
    borderRadius: RADIUS.kartu,
  },
  barisRiwayatDitekan: {
    backgroundColor: WARNA.garisTepi,
  },
  ikonRiwayat: {
    marginRight: SPASI.s,
  },
  teksRiwayat: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  tombolHapusSatu: {
    padding: SPASI.s,
    borderRadius: RADIUS.kapsul,
  },
  tombolHapusSatuDitekan: {
    backgroundColor: WARNA.garisTepi,
  },
  wadahHasil: {
    width: '100%',
  },
  teksJumlahHasil: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    marginBottom: SPASI.m,
  },
});
