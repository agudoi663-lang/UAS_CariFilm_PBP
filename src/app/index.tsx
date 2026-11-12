// src/app/index.tsx
// Rute Beranda (/):
// 1. Kolom pencarian (meneruskan teks ke /search?q=...).
// 2. Tab Kategori tontonan (Semua, Film, Anime, Donghua, Drakor).
// 3. Pada tab Semua: Menampilkan daftar Sedang Tayang (dengan toggle ID vs Global), Populer, dan Pintasan Genre.
// 4. Pada tab spesifik: Menampilkan hasil discover kategori terkait dalam grid responsif.

import React, { useCallback, useEffect, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DaftarGenrePintasan } from '@/components/DaftarGenrePintasan';
import { GridResponsif } from '@/components/GridResponsif';
import { StatusTampilan } from '@/components/StatusTampilan';
import { TabKategori } from '@/components/TabKategori';
import { FONT, LAYOUT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import {
  ambilKategori,
  ambilPopuler,
  ambilSedangTayang,
} from '@/services/tmdbApi';
import { ItemTontonan, KategoriTab } from '@/types/tmdb';

export default function BerandaScreen() {
  const router = useRouter();

  // State pencarian di beranda
  const [teksCari, setTeksCari] = useState('');

  // State tab kategori
  const [kategoriAktif, setKategoriAktif] = useState<KategoriTab>('semua');

  // State daftar sedang tayang (tab Semua)
  const [wilayahSedangTayang, setWilayahSedangTayang] = useState<'ID' | undefined>('ID');
  const [daftarSedangTayang, setDaftarSedangTayang] = useState<ItemTontonan[]>([]);
  const [loadingSedangTayang, setLoadingSedangTayang] = useState(false);
  const [errorSedangTayang, setErrorSedangTayang] = useState<string | null>(null);

  // State daftar populer (tab Semua)
  const [daftarPopuler, setDaftarPopuler] = useState<ItemTontonan[]>([]);
  const [loadingPopuler, setLoadingPopuler] = useState(false);
  const [errorPopuler, setErrorPopuler] = useState<string | null>(null);

  // State daftar kategori spesifik
  const [daftarKategori, setDaftarKategori] = useState<ItemTontonan[]>([]);
  const [loadingKategori, setLoadingKategori] = useState(false);
  const [errorKategori, setErrorKategori] = useState<string | null>(null);

  // Menangani submit pencarian di Beranda -> teruskan ke /search?q=...
  const handleKirimPencarian = () => {
    if (teksCari.trim()) {
      Keyboard.dismiss();
      router.push({
        pathname: '/search',
        params: { q: teksCari.trim() },
      });
    }
  };

  // Muat data sedang tayang
  const muatSedangTayang = useCallback(async () => {
    setLoadingSedangTayang(true);
    setErrorSedangTayang(null);
    try {
      const data = await ambilSedangTayang(wilayahSedangTayang);
      setDaftarSedangTayang(data.slice(0, 8)); // Ambil 8 tontonan pertama
    } catch (err) {
      setErrorSedangTayang(err instanceof Error ? err.message : 'Gagal memuat film sedang tayang.');
    } finally {
      setLoadingSedangTayang(false);
    }
  }, [wilayahSedangTayang]);

  // Muat data populer
  const muatPopuler = useCallback(async () => {
    setLoadingPopuler(true);
    setErrorPopuler(null);
    try {
      const [filmPopuler, tvPopuler] = await Promise.all([
        ambilPopuler('movie'),
        ambilPopuler('tv'),
      ]);
      // Gabungkan bergantian film dan serial populer
      const gabungan: ItemTontonan[] = [];
      const panjang = Math.max(filmPopuler.length, tvPopuler.length);
      for (let i = 0; i < panjang && gabungan.length < 8; i++) {
        if (i < filmPopuler.length) gabungan.push(filmPopuler[i]);
        if (i < tvPopuler.length && gabungan.length < 8) gabungan.push(tvPopuler[i]);
      }
      setDaftarPopuler(gabungan);
    } catch (err) {
      setErrorPopuler(err instanceof Error ? err.message : 'Gagal memuat tontonan populer.');
    } finally {
      setLoadingPopuler(false);
    }
  }, []);

  // Muat data untuk tab kategori aktif
  const muatKategori = useCallback(async () => {
    if (kategoriAktif === 'semua') return;
    setLoadingKategori(true);
    setErrorKategori(null);
    try {
      const data = await ambilKategori(kategoriAktif);
      setDaftarKategori(data);
    } catch (err) {
      setErrorKategori(err instanceof Error ? err.message : 'Gagal memuat kategori tontonan.');
    } finally {
      setLoadingKategori(false);
    }
  }, [kategoriAktif]);

  useEffect(() => {
    if (kategoriAktif === 'semua') {
      muatSedangTayang();
      muatPopuler();
    } else {
      muatKategori();
    }
  }, [kategoriAktif, muatSedangTayang, muatPopuler, muatKategori]);

  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={styles.wadahScroll}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.kontenTengah, { maxWidth: LAYOUT.lebarMaksWeb }]}>
        {/* Banner Sambutan & Kolom Pencarian */}
        <View style={styles.bannerHero}>
          <Text style={styles.judulHero}>
            Temukan Tontonan Favoritmu
          </Text>
          <Text style={styles.subjudulHero}>
            Jelajahi ribuan film, serial TV, anime, donghua, dan drakor terkini.
          </Text>

          {/* Kolom Pencarian Beranda (Meneruskan ke /search?q=...) */}
          <View style={styles.kotakPencarian}>
            <Ionicons name="search" size={20} color={WARNA.teksSekunder} style={styles.ikonCari} />
            <TextInput
              style={styles.inputCari}
              placeholder="Cari judul film atau serial TV..."
              placeholderTextColor={WARNA.teksSekunder}
              value={teksCari}
              onChangeText={setTeksCari}
              onSubmitEditing={handleKirimPencarian}
              returnKeyType="search"
            />
            {teksCari.length > 0 && (
              <Pressable
                onPress={() => setTeksCari('')}
                style={styles.tombolHapusTeks}
              >
                <Ionicons name="close-circle" size={18} color={WARNA.teksSekunder} />
              </Pressable>
            )}
            <Pressable
              style={({ pressed }) => [styles.tombolCariAksi, pressed && styles.ditekan]}
              onPress={handleKirimPencarian}
            >
              <Text style={styles.teksTombolCari}>Cari</Text>
            </Pressable>
          </View>
        </View>

        {/* Tab Kategori Tontonan */}
        <View style={styles.bagianKategori}>
          <TabKategori
            kategoriAktif={kategoriAktif}
            onPilihKategori={(kat) => setKategoriAktif(kat)}
          />
        </View>

        {/* KONTEN BERDASARKAN TAB */}
        {kategoriAktif === 'semua' ? (
          <>
            {/* Bagian 1: Sedang Tayang di Bioskop */}
            <View style={styles.bagianKonten}>
              <View style={styles.headerBagian}>
                <View style={styles.wadahJudulBagian}>
                  <Ionicons name="play-circle-outline" size={20} color={WARNA.aksen} />
                  <Text style={styles.judulBagian}>Sedang Tayang</Text>
                </View>

                {/* Toggle Wilayah: Indonesia vs Global */}
                <View style={styles.saklarWilayah}>
                  <Pressable
                    style={[
                      styles.tombolWilayah,
                      wilayahSedangTayang === 'ID' && styles.tombolWilayahAktif,
                    ]}
                    onPress={() => setWilayahSedangTayang('ID')}
                  >
                    <Text
                      style={[
                        styles.teksWilayah,
                        wilayahSedangTayang === 'ID' && styles.teksWilayahAktif,
                      ]}
                    >
                      Indonesia
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.tombolWilayah,
                      wilayahSedangTayang === undefined && styles.tombolWilayahAktif,
                    ]}
                    onPress={() => setWilayahSedangTayang(undefined)}
                  >
                    <Text
                      style={[
                        styles.teksWilayah,
                        wilayahSedangTayang === undefined && styles.teksWilayahAktif,
                      ]}
                    >
                      Global
                    </Text>
                  </Pressable>
                </View>
              </View>

              {loadingSedangTayang ? (
                <StatusTampilan tipe="loading" pesan="Memuat film sedang tayang..." />
              ) : errorSedangTayang ? (
                <StatusTampilan
                  tipe="error"
                  pesan={errorSedangTayang}
                  onCobaLagi={muatSedangTayang}
                />
              ) : daftarSedangTayang.length === 0 ? (
                <StatusTampilan tipe="empty" pesan="Tidak ada film sedang tayang saat ini." />
              ) : (
                <GridResponsif items={daftarSedangTayang} />
              )}
            </View>

            {/* Bagian 2: Populer Minggu Ini */}
            <View style={styles.bagianKonten}>
              <View style={styles.headerBagian}>
                <View style={styles.wadahJudulBagian}>
                  <Ionicons name="trending-up-outline" size={20} color={WARNA.aksen} />
                  <Text style={styles.judulBagian}>Populer Minggu Ini</Text>
                </View>
              </View>

              {loadingPopuler ? (
                <StatusTampilan tipe="loading" pesan="Memuat tontonan populer..." />
              ) : errorPopuler ? (
                <StatusTampilan
                  tipe="error"
                  pesan={errorPopuler}
                  onCobaLagi={muatPopuler}
                />
              ) : (
                <GridResponsif items={daftarPopuler} />
              )}
            </View>

            {/* Bagian 3: Pintasan Genre */}
            <DaftarGenrePintasan />
          </>
        ) : (
          /* Tampilan saat salah satu tab kategori spesifik aktif (Film, Anime, Donghua, Drakor) */
          <View style={styles.bagianKonten}>
            <View style={styles.headerBagian}>
              <Text style={styles.judulBagian}>
                {kategoriAktif === 'film'
                  ? 'Koleksi Film'
                  : kategoriAktif === 'anime'
                  ? 'Koleksi Anime Populer'
                  : kategoriAktif === 'donghua'
                  ? 'Koleksi Donghua Populer'
                  : 'Koleksi Drama Korea (Drakor)'}
              </Text>
            </View>

            {loadingKategori ? (
              <StatusTampilan tipe="loading" pesan={`Memuat tontonan ${kategoriAktif}...`} />
            ) : errorKategori ? (
              <StatusTampilan
                tipe="error"
                pesan={errorKategori}
                onCobaLagi={muatKategori}
              />
            ) : daftarKategori.length === 0 ? (
              <StatusTampilan tipe="empty" pesan="Belum ada tontonan di kategori ini." />
            ) : (
              <GridResponsif items={daftarKategori} />
            )}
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
  bannerHero: {
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kartu,
    padding: SPASI.l,
    marginVertical: SPASI.m,
  },
  judulHero: {
    fontFamily: FONT.bold,
    fontSize: UKURAN_FONT.judulHalaman,
    color: WARNA.teksUtama,
    marginBottom: SPASI.s,
  },
  subjudulHero: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    marginBottom: SPASI.l,
    lineHeight: 20,
  },
  kotakPencarian: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WARNA.latar,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kapsul,
    paddingHorizontal: SPASI.m,
    height: 48,
  },
  ikonCari: {
    marginRight: SPASI.s,
  },
  inputCari: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
    height: '100%',
    paddingVertical: 0,
  },
  tombolHapusTeks: {
    padding: 4,
    marginRight: SPASI.s,
  },
  tombolCariAksi: {
    backgroundColor: WARNA.aksen,
    paddingVertical: 6,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
  },
  teksTombolCari: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksUtama,
  },
  bagianKategori: {
    marginBottom: SPASI.m,
  },
  bagianKonten: {
    marginBottom: SPASI.xl,
  },
  headerBagian: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPASI.m,
    flexWrap: 'wrap',
    gap: SPASI.s,
  },
  wadahJudulBagian: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
  },
  judulBagian: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.judulBagian,
    color: WARNA.teksUtama,
  },
  saklarWilayah: {
    flexDirection: 'row',
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
    borderColor: WARNA.garisTepi,
    padding: 2,
  },
  tombolWilayah: {
    paddingVertical: 4,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
  },
  tombolWilayahAktif: {
    backgroundColor: WARNA.aksen,
  },
  teksWilayah: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
  },
  teksWilayahAktif: {
    color: WARNA.teksUtama,
  },
  ditekan: {
    opacity: 0.8,
  },
});
