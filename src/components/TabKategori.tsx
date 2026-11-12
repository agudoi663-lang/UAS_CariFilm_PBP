// src/components/TabKategori.tsx
// Baris tombol kapsul geser untuk memilih kategori tontonan: Semua, Film, Anime, Donghua, atau Drakor.
// Menampilkan status aktif dengan warna aksen merah dan radius kapsul (999).

import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import { FONT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { KategoriTab } from '@/types/tmdb';

interface TabKategoriProps {
  kategoriAktif: KategoriTab;
  onPilihKategori: (kategori: KategoriTab) => void;
}

interface ItemTab {
  id: KategoriTab;
  label: string;
}

const DAFTAR_KATEGORI: ItemTab[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'film', label: 'Film' },
  { id: 'anime', label: 'Anime' },
  { id: 'donghua', label: 'Donghua' },
  { id: 'drakor', label: 'Drakor' },
];

export function TabKategori({ kategoriAktif, onPilihKategori }: TabKategoriProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {DAFTAR_KATEGORI.map((tab) => {
        const aktif = tab.id === kategoriAktif;
        return (
          <Pressable
            key={tab.id}
            style={({ pressed }) => [
              styles.kapsul,
              aktif ? styles.kapsulAktif : styles.kapsulPasif,
              pressed && styles.ditekan,
            ]}
            onPress={() => onPilihKategori(tab.id)}
          >
            <Text
              style={[
                styles.teksKapsul,
                aktif ? styles.teksAktif : styles.teksPasif,
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
    paddingVertical: SPASI.s,
  },
  kapsul: {
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
  },
  kapsulAktif: {
    backgroundColor: WARNA.aksen,
    borderColor: WARNA.aksen,
  },
  kapsulPasif: {
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
  },
  teksKapsul: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
  },
  teksAktif: {
    color: WARNA.teksUtama,
  },
  teksPasif: {
    color: WARNA.teksSekunder,
  },
  ditekan: {
    opacity: 0.8,
  },
});

