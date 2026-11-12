// src/components/StatusTampilan.tsx
// Komponen seragam untuk 3 state antarmuka: Loading State, Empty State, dan Error State (beserta tombol Coba Lagi).
// Memastikan pesan kesalahan ramah pengguna dan berbahasa Indonesia.

import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';

interface StatusTampilanProps {
  tipe: 'loading' | 'empty' | 'error';
  pesan?: string;
  onCobaLagi?: () => void;
}

export function StatusTampilan({ tipe, pesan, onCobaLagi }: StatusTampilanProps) {
  if (tipe === 'loading') {
    return (
      <View style={styles.wadah}>
        <ActivityIndicator size="large" color={WARNA.aksen} />
        <Text style={styles.teksLoading}>{pesan || 'Memuat data tontonan...'}</Text>
      </View>
    );
  }

  if (tipe === 'empty') {
    return (
      <View style={styles.wadah}>
        <Ionicons name="film-outline" size={48} color={WARNA.teksSekunder} />
        <Text style={styles.teksJudul}>Tidak Ada Data</Text>
        <Text style={styles.teksDeskripsi}>
          {pesan || 'Belum ada data tontonan yang cocok untuk ditampilkan.'}
        </Text>
      </View>
    );
  }

  // Tipe 'error'
  return (
    <View style={styles.wadah}>
      <Ionicons name="alert-circle-outline" size={48} color={WARNA.aksen} />
      <Text style={styles.teksJudul}>Terjadi Kesalahan</Text>
      <Text style={styles.teksDeskripsi}>
        {pesan || 'Gagal memuat data dari TMDB. Silakan periksa koneksi internet Anda.'}
      </Text>
      {onCobaLagi && (
        <Pressable
          style={({ pressed }) => [styles.tombolCobaLagi, pressed && styles.tombolDitekan]}
          onPress={onCobaLagi}
        >
          <Ionicons name="refresh-outline" size={18} color={WARNA.teksUtama} />
          <Text style={styles.teksTombol}>Coba Lagi</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wadah: {
    paddingVertical: SPASI.xl,
    paddingHorizontal: SPASI.m,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  teksLoading: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    marginTop: SPASI.m,
    textAlign: 'center',
  },
  teksJudul: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.judulBagian,
    color: WARNA.teksUtama,
    marginTop: SPASI.m,
    marginBottom: SPASI.s,
    textAlign: 'center',
  },
  teksDeskripsi: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    textAlign: 'center',
    maxWidth: 400,
    marginBottom: SPASI.m,
    lineHeight: 20,
  },
  tombolCobaLagi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
    backgroundColor: WARNA.aksen,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    marginTop: SPASI.s,
  },
  tombolDitekan: {
    opacity: 0.8,
  },
  teksTombol: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
});

