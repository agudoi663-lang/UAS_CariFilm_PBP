// src/app/favorit.tsx
// Rute Favorit (/favorit):
// Menampilkan seluruh tontonan yang telah disimpan di penyimpanan lokal (AsyncStorage).
// Disajikan dalam wadah GridResponsif dan dapat diklik menuju halaman detail.

import React, { useCallback } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { GridResponsif } from '@/components/GridResponsif';
import { StatusTampilan } from '@/components/StatusTampilan';
import { FONT, LAYOUT, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { useFavorit } from '@/hooks/useFavorit';

export default function LayarFavorit() {
  const { daftarFavorit, loading, muatFavorit } = useFavorit();

  // Muat ulang daftar favorit setiap kali layar ini mendapatkan fokus kembali
  useFocusEffect(
    useCallback(() => {
      muatFavorit();
    }, [muatFavorit])
  );

  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={styles.wadahScroll}
    >
      <View style={[styles.kontenTengah, { maxWidth: LAYOUT.lebarMaksWeb }]}>
        {/* Header Layar Favorit */}
        <View style={styles.headerArea}>
          <View style={styles.wadahJudul}>
            <Ionicons name="bookmark" size={24} color={WARNA.aksen} />
            <Text style={styles.judulLayar}>Daftar Favorit</Text>
          </View>
          <Text style={styles.deskripsiLayar}>
            Koleksi film dan serial TV yang Anda simpan untuk ditonton nanti.
          </Text>
        </View>

        {/* Status Konten */}
        {loading ? (
          <StatusTampilan tipe="loading" pesan="Memuat daftar favorit..." />
        ) : daftarFavorit.length === 0 ? (
          <StatusTampilan
            tipe="empty"
            pesan="Belum ada judul yang disimpan ke daftar favorit. Buka rute Beranda atau Pencarian dan klik tombol 'Simpan Favorit' pada halaman detail."
          />
        ) : (
          <View style={styles.wadahGrid}>
            <Text style={styles.teksTotal}>
              Tersimpan {daftarFavorit.length} tontonan
            </Text>
            <GridResponsif items={daftarFavorit} />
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
  wadahJudul: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
    marginBottom: SPASI.s,
  },
  judulLayar: {
    fontFamily: FONT.bold,
    fontSize: UKURAN_FONT.judulHalaman,
    color: WARNA.teksUtama,
  },
  deskripsiLayar: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
  },
  wadahGrid: {
    width: '100%',
  },
  teksTotal: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    marginBottom: SPASI.m,
  },
});

