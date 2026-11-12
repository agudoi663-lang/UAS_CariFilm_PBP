// src/app/search.tsx
// Rute Hasil Pencarian (/search):
// Menampilkan kolom pencarian mandiri dengan jeda ketik (debounce 400 ms).
// Memanggil endpoint TMDB /search/multi dengan AbortController untuk mencegah race condition.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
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
import { cariMulti } from '@/services/tmdbApi';
import { ItemTontonan } from '@/types/tmdb';

export default function LayarPencarian() {
  const { q } = useLocalSearchParams<{ q?: string }>();

  // State teks pencarian langsung & debounced
  const [inputTeks, setInputTeks] = useState(q || '');
  const queryDebounced = useDebounce(inputTeks, 400);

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

          {/* Kotak Input Pencarian Mandiri */}
          <View style={styles.kotakInput}>
            <Ionicons name="search" size={20} color={WARNA.teksSekunder} style={styles.ikonInput} />
            <TextInput
              style={styles.inputField}
              placeholder="Ketik judul yang ingin dicari..."
              placeholderTextColor={WARNA.teksSekunder}
              value={inputTeks}
              onChangeText={setInputTeks}
              autoFocus={!q}
              returnKeyType="search"
            />
            {inputTeks.length > 0 && (
              <Pressable
                onPress={() => setInputTeks('')}
                style={styles.tombolBersihkan}
              >
                <Ionicons name="close-circle" size={20} color={WARNA.teksSekunder} />
              </Pressable>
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
            <GridResponsif items={hasil} />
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
