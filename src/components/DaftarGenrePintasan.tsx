// src/components/DaftarGenrePintasan.tsx
// Pintasan chip daftar genre resmi TMDB (dibedakan antara daftar genre movie dan tv).
// Dapat dipakai mandiri di Beranda (dengan saklar Film/Serial TV) maupun terkunci di halaman Eksplorasi Genre
// agar genre terpilih ditandai aktif dan digulir otomatis sampai terlihat di layar.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FONT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { ambilDaftarGenre } from '@/services/tmdbApi';
import { Genre, JenisTontonan } from '@/types/tmdb';

// Daftar fallback lengkap genre resmi TMDB (bahasa id-ID) bila jaringan belum siap/gagal
export const FALLBACK_GENRE_MOVIE: Genre[] = [
  { id: 28, nama: 'Aksi' },
  { id: 12, nama: 'Petualangan' },
  { id: 16, nama: 'Animasi' },
  { id: 35, nama: 'Komedi' },
  { id: 80, nama: 'Kejahatan' },
  { id: 99, nama: 'Dokumenter' },
  { id: 18, nama: 'Drama' },
  { id: 10751, nama: 'Keluarga' },
  { id: 14, nama: 'Fantasi' },
  { id: 36, nama: 'Sejarah' },
  { id: 27, nama: 'Kengerian' },
  { id: 10402, nama: 'Musik' },
  { id: 9648, nama: 'Misteri' },
  { id: 10749, nama: 'Percintaan' },
  { id: 878, nama: 'Cerita Fiksi' },
  { id: 10770, nama: 'Film TV' },
  { id: 53, nama: 'Cerita Seru' },
  { id: 10752, nama: 'Kejahatan' },
  { id: 37, nama: 'Barat' },
];

export const FALLBACK_GENRE_TV: Genre[] = [
  { id: 10759, nama: 'Aksi & Petualangan' },
  { id: 16, nama: 'Animasi' },
  { id: 35, nama: 'Komedi' },
  { id: 80, nama: 'Kejahatan' },
  { id: 99, nama: 'Dokumenter' },
  { id: 18, nama: 'Drama' },
  { id: 10751, nama: 'Keluarga' },
  { id: 10762, nama: 'Anak-anak' },
  { id: 9648, nama: 'Misteri' },
  { id: 10763, nama: 'Berita' },
  { id: 10764, nama: 'Realitas' },
  { id: 10765, nama: 'Sci-fi & Fantasy' },
  { id: 10766, nama: 'Sabun' },
  { id: 10767, nama: 'Bicara' },
  { id: 10768, nama: 'Kejahatan dan Politik' },
  { id: 37, nama: 'Barat' },
];

/**
 * Mengembalikan daftar genre cadangan yang terpisah antara Film dan Serial TV.
 */
export function getDaftarGenreFallback(jenis: JenisTontonan): Genre[] {
  return jenis === 'tv' ? FALLBACK_GENRE_TV : FALLBACK_GENRE_MOVIE;
}

interface DaftarGenrePintasanProps {
  /** Mengunci atau menyinkronkan jenis tontonan ('movie' | 'tv') dari luar komponen */
  jenisAktif?: JenisTontonan;
  /** ID genre yang sedang dipilih agar diberi gaya aktif dan digulir agar terlihat */
  genreAktifId?: number;
  /** Menyembunyikan pengalih Film/Serial TV saat dipakai di halaman genre yang sudah spesifik jenisnya */
  sembunyikanSaklarJenis?: boolean;
  /** Daftar genre dari parent agar tidak perlu memanggil /genre/{jenis}/list berulang kali */
  daftarGenreEksternal?: Genre[];
  /** Handler khusus saat pengguna memilih chip genre (default menavigasi dengan router.push) */
  onPilihGenre?: (genre: Genre, jenis: JenisTontonan) => void;
  /** Judul seksi opsional */
  judulBagian?: string;
}

export function DaftarGenrePintasan({
  jenisAktif,
  genreAktifId,
  sembunyikanSaklarJenis = false,
  daftarGenreEksternal,
  onPilihGenre,
  judulBagian = 'Pintasan Genre',
}: DaftarGenrePintasanProps) {
  const router = useRouter();
  const [jenisInternal, setJenisInternal] = useState<JenisTontonan>(jenisAktif ?? 'movie');
  const jenisEfektif = jenisAktif ?? jenisInternal;

  const [daftarGenreInternal, setDaftarGenreInternal] = useState<Genre[]>(() =>
    getDaftarGenreFallback(jenisEfektif)
  );
  const [hoveredGenreId, setHoveredGenreId] = useState<number | null>(null);

  // Ref untuk menggulir daftar genre horizontal sampai chip terpilih tampak di layar
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const lebarViewportRef = useRef<number>(0);
  const posisiChipMapRef = useRef<Map<number, { x: number; width: number }>>(new Map());

  // Muat daftar genre resmi bila parent tidak memasok daftarGenreEksternal
  useEffect(() => {
    if (daftarGenreEksternal !== undefined) return;

    let aktif = true;
    const controller = new AbortController();

    async function muat() {
      try {
        const data = await ambilDaftarGenre(jenisEfektif, controller.signal);
        if (aktif && data.length > 0) {
          setDaftarGenreInternal(data);
        }
      } catch {
        if (aktif) {
          setDaftarGenreInternal(getDaftarGenreFallback(jenisEfektif));
        }
      }
    }

    muat();

    return () => {
      aktif = false;
      controller.abort();
    };
  }, [jenisEfektif, daftarGenreEksternal]);

  // Bersihkan koordinat chip lama setiap kali jenis berubah agar posisi layout ulang akurat
  useEffect(() => {
    posisiChipMapRef.current.clear();
  }, [jenisEfektif]);

  const daftarTampil = useMemo(
    () => (daftarGenreEksternal !== undefined ? daftarGenreEksternal : daftarGenreInternal),
    [daftarGenreEksternal, daftarGenreInternal]
  );

  // Menggulir ScrollView horizontal sehingga chip yang dipilih pengguna terlihat di area pandang
  const gulirKeChipAktif = useCallback((targetId?: number) => {
    if (targetId === undefined) return;
    const posisi = posisiChipMapRef.current.get(targetId);
    const scrollView = scrollViewRef.current;
    if (!posisi || !scrollView) return;

    const lebarViewport = lebarViewportRef.current;
    const targetX =
      lebarViewport > 0
        ? Math.max(0, posisi.x - (lebarViewport - posisi.width) / 2)
        : Math.max(0, posisi.x - SPASI.m);

    scrollView.scrollTo({ x: targetX, y: 0, animated: true });
  }, []);

  // Jalankan pengguliran setiap kali genre aktif atau daftar genre berubah (berguna saat ganti genre di tempat)
  useEffect(() => {
    if (genreAktifId === undefined) return;
    const timer = setTimeout(() => {
      gulirKeChipAktif(genreAktifId);
    }, 60);
    return () => clearTimeout(timer);
  }, [genreAktifId, daftarTampil, gulirKeChipAktif]);

  const handleKlikGenre = (genre: Genre) => {
    if (onPilihGenre) {
      onPilihGenre(genre, jenisEfektif);
      return;
    }

    router.push({
      pathname: '/genre/[jenis]/[id]',
      params: { jenis: jenisEfektif, id: String(genre.id), nama: genre.nama },
    });
  };

  return (
    <View style={styles.wadah}>
      {/* Baris Header: Judul Pintasan dan Pengalih Jenis Opsional */}
      <View style={styles.barisHeader}>
        <View style={styles.wadahIkon}>
          <Ionicons name="pricetags-outline" size={18} color={WARNA.aksen} />
          <Text style={styles.judulBagian}>{judulBagian}</Text>
        </View>

        {!sembunyikanSaklarJenis && (
          <View style={styles.saklarJenis}>
            <Pressable
              style={[
                styles.tombolJenis,
                jenisEfektif === 'movie' && styles.tombolJenisAktif,
              ]}
              onPress={() => setJenisInternal('movie')}
            >
              <Text
                style={[
                  styles.teksJenis,
                  jenisEfektif === 'movie' && styles.teksJenisAktif,
                ]}
              >
                Film
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.tombolJenis,
                jenisEfektif === 'tv' && styles.tombolJenisAktif,
              ]}
              onPress={() => setJenisInternal('tv')}
            >
              <Text
                style={[
                  styles.teksJenis,
                  jenisEfektif === 'tv' && styles.teksJenisAktif,
                ]}
              >
                Serial TV
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Chip Daftar Genre Geser Horizontal */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.daftarChip}
        onLayout={(e) => {
          lebarViewportRef.current = e.nativeEvent.layout.width;
          gulirKeChipAktif(genreAktifId);
        }}
        onContentSizeChange={() => {
          gulirKeChipAktif(genreAktifId);
        }}
      >
        {daftarTampil.map((genre) => {
          const aktif = genreAktifId !== undefined && genre.id === genreAktifId;
          const hovered = hoveredGenreId === genre.id;

          return (
            <Pressable
              key={genre.id}
              style={({ pressed }) => [
                styles.chip,
                aktif && styles.chipAktif,
                !aktif && hovered && styles.chipHover,
                pressed && styles.chipDitekan,
              ]}
              onPress={() => handleKlikGenre(genre)}
              onHoverIn={() => setHoveredGenreId(genre.id)}
              onHoverOut={() => setHoveredGenreId((prev) => (prev === genre.id ? null : prev))}
              onLayout={(e) => {
                posisiChipMapRef.current.set(genre.id, {
                  x: e.nativeEvent.layout.x,
                  width: e.nativeEvent.layout.width,
                });
                if (aktif) {
                  gulirKeChipAktif(genreAktifId);
                }
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: aktif }}
              accessibilityLabel={`Genre ${genre.nama}`}
            >
              <Text style={[styles.teksChip, aktif && styles.teksChipAktif]}>
                {genre.nama}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wadah: {
    width: '100%',
    marginVertical: SPASI.m,
  },
  barisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPASI.s,
    paddingHorizontal: SPASI.s,
  },
  wadahIkon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
  },
  judulBagian: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.judulBagian,
    color: WARNA.teksUtama,
  },
  saklarJenis: {
    flexDirection: 'row',
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
    borderColor: WARNA.garisTepi,
    padding: 2,
  },
  tombolJenis: {
    paddingVertical: 4,
    paddingHorizontal: SPASI.s,
    borderRadius: RADIUS.kapsul,
  },
  tombolJenisAktif: {
    backgroundColor: WARNA.aksen,
  },
  teksJenis: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
  },
  teksJenisAktif: {
    color: WARNA.teksUtama,
  },
  daftarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
    paddingHorizontal: SPASI.s,
    paddingVertical: SPASI.s,
  },
  chip: {
    backgroundColor: WARNA.kartu,
    borderWidth: 1,
    borderColor: WARNA.garisTepi,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    cursor: 'pointer',
  },
  chipAktif: {
    backgroundColor: WARNA.aksen,
    borderColor: WARNA.aksen,
  },
  chipHover: {
    backgroundColor: WARNA.placeholder,
    borderColor: WARNA.aksen,
  },
  chipDitekan: {
    opacity: 0.85,
    backgroundColor: WARNA.placeholder,
    borderColor: WARNA.aksen,
  },
  teksChip: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  teksChipAktif: {
    fontFamily: FONT.semiBold,
    color: WARNA.teksUtama,
  },
});
