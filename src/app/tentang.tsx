// src/app/tentang.tsx
// Rute Layar Tentang (/tentang):
// Menampilkan informasi aplikasi CariFilm, arsitektur teknologi,
// serta teks atribusi resmi TMDB API wajib.

import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONT, LAYOUT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';

export default function LayarTentang() {
  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={styles.wadahScroll}
    >
      <View style={[styles.kontenTengah, { maxWidth: LAYOUT.lebarMaksWeb }]}>
        {/* Banner Aplikasi */}
        <View style={styles.kartuUtama}>
          <View style={styles.ikonLogoWadah}>
            <Ionicons name="film" size={36} color={WARNA.aksen} />
          </View>
          <Text style={styles.namaAplikasi}>
            Cari<Text style={styles.aksenNama}>Film</Text>
          </Text>
          <Text style={styles.versiAplikasi}>Versi 1.0.0 (Expo SDK 58)</Text>
          <Text style={styles.deskripsiAplikasi}>
            CariFilm adalah aplikasi penjelajah film, serial televisi, anime, donghua, dan drama Korea
            lintas platform (Web & Mobile) yang dibangun dengan standar modular, arsitektur adapter data,
            dan tema terpusat.
          </Text>
        </View>

        {/* Panel Fitur Utama */}
        <View style={styles.panelInfo}>
          <Text style={styles.judulPanel}>Fitur Unggulan</Text>

          <View style={styles.itemFitur}>
            <Ionicons name="search-outline" size={20} color={WARNA.aksen} />
            <View style={styles.infoFitur}>
              <Text style={styles.judulFitur}>Pencarian Responsif</Text>
              <Text style={styles.keteranganFitur}>
                Didukung jeda ketik 400 ms dan AbortController untuk mencegah race condition.
              </Text>
            </View>
          </View>

          <View style={styles.itemFitur}>
            <Ionicons name="swap-horizontal-outline" size={20} color={WARNA.aksen} />
            <View style={styles.infoFitur}>
              <Text style={styles.judulFitur}>Adapter Data TMDB</Text>
              <Text style={styles.keteranganFitur}>
                Menyelaraskan struktur Film (Sutradara/Runtime) dan Serial TV (Kreator/Episode).
              </Text>
            </View>
          </View>

          <View style={styles.itemFitur}>
            <Ionicons name="dice-outline" size={20} color={WARNA.aksen} />
            <View style={styles.infoFitur}>
              <Text style={styles.judulFitur}>Eksplorasi Genre & Acak</Text>
              <Text style={styles.keteranganFitur}>
                Pengelompokan per tahun rilis, urutan A-Z/Z-A, dan rekomendasi tontonan acak instan.
              </Text>
            </View>
          </View>

          <View style={styles.itemFitur}>
            <Ionicons name="bookmark-outline" size={20} color={WARNA.aksen} />
            <View style={styles.infoFitur}>
              <Text style={styles.judulFitur}>Penyimpanan Lokal Favorit</Text>
              <Text style={styles.keteranganFitur}>
                Menyimpan koleksi favorit secara persisten di Web dan Mobile melalui AsyncStorage.
              </Text>
            </View>
          </View>
        </View>

        {/* Panel Atribusi Wajib TMDB */}
        <View style={styles.panelAtribusi}>
          <View style={styles.headerAtribusi}>
            <Ionicons name="shield-checkmark-outline" size={20} color={WARNA.bintang} />
            <Text style={styles.judulAtribusi}>Atribusi Sumber Data (TMDB)</Text>
          </View>

          {/* Kalimat wajib persis sesuai aturan TMDB */}
          <View style={styles.kotakKutipan}>
            <Text style={styles.teksKutipanWajib}>
              {`"This product uses the TMDB API but is not endorsed or certified by TMDB"`}
            </Text>
          </View>

          <Text style={styles.keteranganAtribusi}>
            Aplikasi CariFilm menggunakan antarmuka pemrograman aplikasi (API) The Movie Database (TMDB)
            v3 sebagai sumber data katalog tontonan, sinopsis, peringkat, dan informasi kru/pemeran.
          </Text>
        </View>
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
    gap: SPASI.l,
  },
  kartuUtama: {
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kartu,
    padding: SPASI.l,
    alignItems: 'center',
    textAlign: 'center',
  },
  ikonLogoWadah: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(229, 72, 77, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(229, 72, 77, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPASI.m,
  },
  namaAplikasi: {
    fontFamily: FONT.bold,
    fontSize: UKURAN_FONT.judulHalaman,
    color: WARNA.teksUtama,
    letterSpacing: 0.5,
  },
  aksenNama: {
    color: WARNA.aksen,
  },
  versiAplikasi: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.aksen,
    marginVertical: SPASI.s,
  },
  deskripsiAplikasi: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 600,
    marginTop: SPASI.s,
  },
  panelInfo: {
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kartu,
    padding: SPASI.l,
    gap: SPASI.m,
  },
  judulPanel: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.judulBagian,
    color: WARNA.teksUtama,
    marginBottom: SPASI.s,
  },
  itemFitur: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPASI.m,
  },
  infoFitur: {
    flex: 1,
  },
  judulFitur: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
    marginBottom: 2,
  },
  keteranganFitur: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
    lineHeight: 18,
  },
  panelAtribusi: {
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kartu,
    padding: SPASI.l,
    gap: SPASI.m,
  },
  headerAtribusi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
  },
  judulAtribusi: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.judulBagian,
    color: WARNA.teksUtama,
  },
  kotakKutipan: {
    backgroundColor: WARNA.latar,
    borderLeftWidth: 4,
    borderLeftColor: WARNA.aksen,
    padding: SPASI.m,
    borderRadius: 4,
  },
  teksKutipanWajib: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  keteranganAtribusi: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
    lineHeight: 20,
  },
});
