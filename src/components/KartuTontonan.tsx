// src/components/KartuTontonan.tsx
// Komponen kartu tontonan dengan rasio poster 2:3, judul (maksimal 2 baris), tahun rilis, dan rating berikon bintang.
// Mendukung umpan balik visual saat ditekan dan menavigasi ke halaman /detail/:jenis/:id.

import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FONT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { ItemTontonan } from '@/types/tmdb';

interface KartuTontonanProps {
  item: ItemTontonan;
  onPress?: () => void;
}

export function KartuTontonan({ item, onPress }: KartuTontonanProps) {
  const router = useRouter();

  const handleKlik = () => {
    // Jalankan aksi tambahan jika ada (misal penyimpanan riwayat pencarian)
    onPress?.();

    // Navigasi ke rute detail dengan jenis ('movie' | 'tv') dan id
    router.push({
      pathname: '/detail/[jenis]/[id]',
      params: { jenis: item.jenis, id: String(item.id) },
    });
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.kartu, pressed && styles.kartuDitekan]}
      onPress={handleKlik}
    >
      {/* Wadah Poster Rasio 2:3 */}
      <View style={styles.wadahPoster}>
        {item.posterPath ? (
          <Image
            source={{ uri: item.posterPath }}
            style={styles.gambarPoster}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.placeholderPoster}>
            <Ionicons name="film-outline" size={32} color={WARNA.teksSekunder} />
            <Text style={styles.teksPlaceholder}>Poster tidak ada</Text>
          </View>
        )}

        {/* Badge Jenis (Film / Serial) di pojok kiri atas poster */}
        <View style={styles.badgeJenis}>
          <Text style={styles.teksBadgeJenis}>
            {item.jenis === 'movie' ? 'FILM' : 'TV'}
          </Text>
        </View>

        {/* Badge Rating di pojok kanan bawah poster */}
        <View style={styles.badgeRating}>
          <Ionicons name="star" size={12} color={WARNA.bintang} />
          <Text style={styles.teksRating}>
            {item.rating > 0 ? item.rating.toFixed(1) : '-'}
          </Text>
        </View>
      </View>

      {/* Info Tontonan: Judul & Tahun */}
      <View style={styles.infoWadah}>
        <Text style={styles.judul} numberOfLines={2}>
          {item.judul}
        </Text>
        <Text style={styles.tahun}>
          {item.tahun}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kartu: {
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
  kartuDitekan: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  wadahPoster: {
    width: '100%',
    aspectRatio: 2 / 3, // Rasio 2:3 wajib sesuai spesifikasi
    backgroundColor: WARNA.placeholder,
    position: 'relative',
    overflow: 'hidden',
  },
  gambarPoster: {
    width: '100%',
    height: '100%',
  },
  placeholderPoster: {
    width: '100%',
    height: '100%',
    backgroundColor: WARNA.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPASI.s,
  },
  teksPlaceholder: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
    marginTop: SPASI.s,
    textAlign: 'center',
  },
  badgeJenis: {
    position: 'absolute',
    top: SPASI.s,
    left: SPASI.s,
    backgroundColor: 'rgba(15, 17, 21, 0.85)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: WARNA.garisTepi,
  },
  teksBadgeJenis: {
    fontFamily: FONT.semiBold,
    fontSize: 10,
    color: WARNA.teksUtama,
    letterSpacing: 0.5,
  },
  badgeRating: {
    position: 'absolute',
    bottom: SPASI.s,
    right: SPASI.s,
    backgroundColor: 'rgba(15, 17, 21, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  teksRating: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksUtama,
  },
  infoWadah: {
    padding: SPASI.s,
    justifyContent: 'space-between',
    minHeight: 56,
  },
  judul: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.judulKartu,
    color: WARNA.teksUtama,
    lineHeight: 18,
    marginBottom: 4,
  },
  tahun: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
  },
});

