// src/components/DaftarGenrePintasan.tsx
// Pintasan chip daftar genre resmi TMDB (dibedakan antara daftar genre movie dan tv).
// Mengarahkan pengguna langsung ke rute eksplorasi genre: /genre/:jenis/:id.

import React, { useEffect, useState } from 'react';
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

// Daftar fallback genre jika jaringan belum siap
const FALLBACK_GENRE_MOVIE: Genre[] = [
  { id: 28, nama: 'Aksi' },
  { id: 12, nama: 'Petualangan' },
  { id: 16, nama: 'Animasi' },
  { id: 35, nama: 'Komedi' },
  { id: 80, nama: 'Kejahatan' },
  { id: 18, nama: 'Drama' },
  { id: 14, nama: 'Fantasi' },
  { id: 27, nama: 'Horor' },
  { id: 9648, nama: 'Misteri' },
  { id: 10749, nama: 'Romantis' },
  { id: 878, nama: 'Fiksi Ilmiah' },
  { id: 53, nama: 'Thriller' },
];

const FALLBACK_GENRE_TV: Genre[] = [
  { id: 10759, nama: 'Aksi & Petualangan' },
  { id: 16, nama: 'Animasi' },
  { id: 35, nama: 'Komedi' },
  { id: 80, nama: 'Kejahatan' },
  { id: 18, nama: 'Drama' },
  { id: 9648, nama: 'Misteri' },
  { id: 10765, nama: 'Sci-Fi & Fantasi' },
  { id: 10768, nama: 'Perang & Politik' },
  { id: 10751, nama: 'Keluarga' },
];

export function DaftarGenrePintasan() {
  const router = useRouter();
  const [jenisTerpilih, setJenisTerpilih] = useState<JenisTontonan>('movie');
  const [daftarGenre, setDaftarGenre] = useState<Genre[]>(FALLBACK_GENRE_MOVIE);

  useEffect(() => {
    let aktif = true;
    const controller = new AbortController();

    async function muat() {
      try {
        const data = await ambilDaftarGenre(jenisTerpilih, controller.signal);
        if (aktif && data.length > 0) {
          setDaftarGenre(data);
        }
      } catch {
        if (aktif) {
          setDaftarGenre(jenisTerpilih === 'movie' ? FALLBACK_GENRE_MOVIE : FALLBACK_GENRE_TV);
        }
      }
    }

    muat();

    return () => {
      aktif = false;
      controller.abort();
    };
  }, [jenisTerpilih]);

  const handleKlikGenre = (genre: Genre) => {
    router.push({
      pathname: '/genre/[jenis]/[id]',
      params: { jenis: jenisTerpilih, id: String(genre.id), nama: genre.nama },
    });
  };

  return (
    <View style={styles.wadah}>
      {/* Pengalih Jenis Genre (Film vs TV) */}
      <View style={styles.barisHeader}>
        <View style={styles.wadahIkon}>
          <Ionicons name="pricetags-outline" size={18} color={WARNA.aksen} />
          <Text style={styles.judulBagian}>Pintasan Genre</Text>
        </View>

        <View style={styles.saklarJenis}>
          <Pressable
            style={[
              styles.tombolJenis,
              jenisTerpilih === 'movie' && styles.tombolJenisAktif,
            ]}
            onPress={() => setJenisTerpilih('movie')}
          >
            <Text
              style={[
                styles.teksJenis,
                jenisTerpilih === 'movie' && styles.teksJenisAktif,
              ]}
            >
              Film
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.tombolJenis,
              jenisTerpilih === 'tv' && styles.tombolJenisAktif,
            ]}
            onPress={() => setJenisTerpilih('tv')}
          >
            <Text
              style={[
                styles.teksJenis,
                jenisTerpilih === 'tv' && styles.teksJenisAktif,
              ]}
            >
              Serial TV
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Chip Daftar Genre Geser Horizontal */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.daftarChip}
      >
        {daftarGenre.map((genre) => (
          <Pressable
            key={genre.id}
            style={({ pressed }) => [styles.chip, pressed && styles.chipDitekan]}
            onPress={() => handleKlikGenre(genre)}
          >
            <Text style={styles.teksChip}>{genre.nama}</Text>
          </Pressable>
        ))}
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
  },
  chipDitekan: {
    opacity: 0.8,
    backgroundColor: 'rgba(229, 72, 77, 0.15)',
    borderColor: WARNA.aksen,
  },
  teksChip: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
});

