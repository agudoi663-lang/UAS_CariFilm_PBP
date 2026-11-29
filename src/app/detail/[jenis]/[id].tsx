// src/app/detail/[jenis]/[id].tsx
// Rute Detail (/detail/:jenis/:id):
// Menampilkan rincian komprehensif film ('movie') atau serial TV ('tv').
// Web: Tata letak berdampingan (poster di kiri, rincian di kanan).
// Mobile: Tata letak bertumpuk (poster di atas, rincian di bawah).
// Dilengkapi tombol simpan/hapus favorit yang tersinkronisasi ke AsyncStorage.

import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusTampilan } from '@/components/StatusTampilan';
import { FONT, LAYOUT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { useFavorit } from '@/hooks/useFavorit';
import { ambilDetail, resolusiNamaLatinDetail } from '@/services/tmdbApi';
import { DetailTontonan, Genre, JenisTontonan } from '@/types/tmdb';

/**
 * Chip genre interaktif pada halaman detail.
 * Menggunakan Link asChild dengan style datar (StyleSheet.flatten) agar selaras dengan Slot Expo Router
 * di Web (render tag <a>, kursor tangan, hover) maupun Mobile (efek tekan, area sentuh lega, aksesibilitas link).
 */
function ChipGenreTautan({ genre, jenis }: { genre: Genre; jenis: JenisTontonan }) {
  const [sedangHover, setSedangHover] = useState(false);
  const [sedangTekan, setSedangTekan] = useState(false);

  const gayaChip = StyleSheet.flatten([
    styles.chipGenre,
    sedangHover && styles.chipGenreHover,
    sedangTekan && styles.chipGenreDitekan,
    sedangTekan && styles.ditekan,
  ]);

  return (
    <Link
      href={{
        pathname: '/genre/[jenis]/[id]',
        params: { jenis, id: String(genre.id), nama: genre.nama },
      }}
      asChild
    >
      <Pressable
        style={gayaChip}
        onHoverIn={() => setSedangHover(true)}
        onHoverOut={() => setSedangHover(false)}
        onPressIn={() => setSedangTekan(true)}
        onPressOut={() => setSedangTekan(false)}
        hitSlop={SPASI.s}
        accessibilityRole="link"
        accessibilityLabel={`Lihat daftar ${jenis === 'movie' ? 'film' : 'serial TV'} genre ${genre.nama}`}
      >
        <Text style={styles.teksChipGenre}>{genre.nama}</Text>
      </Pressable>
    </Link>
  );
}

export default function LayarDetailTontonan() {
  const { jenis, id } = useLocalSearchParams<{ jenis: JenisTontonan; id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWeb = width >= LAYOUT.breakpointWeb;

  const [detail, setDetail] = useState<DetailTontonan | null>(null);
  const [loading, setLoading] = useState(true);
  const [pesanError, setPesanError] = useState<string | null>(null);

  // Hook favorit untuk tombol simpan/hapus
  const { cekStatusFavorit, toggleFavorit } = useFavorit();
  const isFavorit = detail ? cekStatusFavorit(detail.id, detail.jenis) : false;

  const muatData = useCallback(async () => {
    if (!jenis || !id) return;
    setLoading(true);
    setPesanError(null);

    const controller = new AbortController();

    try {
      // 1. Tampilkan tontonan segera dengan hasil terbaik (tidak memblokir tampilan)
      const data = await ambilDetail(jenis, id, controller.signal);
      setDetail(data);
      setLoading(false);

      // 2. Perbarui nama orang yang masih beraksara non-Latin di latar belakang secara asinkron
      resolusiNamaLatinDetail(data, controller.signal)
        .then((detailDiperbarui) => {
          if (detailDiperbarui) {
            setDetail(detailDiperbarui);
          }
        })
        .catch(() => {
          // Diamkan bila dibatalkan atau gagal di latar belakang
        });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setPesanError(err instanceof Error ? err.message : 'Gagal memuat rincian tontonan.');
      setLoading(false);
    }
  }, [jenis, id]);

  useEffect(() => {
    muatData();
  }, [muatData]);

  const handleToggleFavorit = async () => {
    if (detail) {
      await toggleFavorit({
        id: detail.id,
        jenis: detail.jenis,
        judul: detail.judul,
        posterPath: detail.posterPath,
        tahun: detail.tahun,
        rating: detail.rating,
      });
    }
  };

  if (loading) {
    return (
      <View style={styles.layar}>
        <StatusTampilan tipe="loading" pesan="Memuat rincian tontonan..." />
      </View>
    );
  }

  if (pesanError || !detail) {
    return (
      <View style={styles.layar}>
        <StatusTampilan
          tipe="error"
          pesan={pesanError || 'Data tontonan tidak ditemukan.'}
          onCobaLagi={muatData}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={styles.wadahScroll}
    >
      <View style={[styles.kontenTengah, { maxWidth: LAYOUT.lebarMaksWeb }]}>
        {/* Tombol Navigasi Kembali */}
        <Pressable
          style={({ pressed }) => [styles.tombolKembali, pressed && styles.ditekan]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color={WARNA.teksUtama} />
          <Text style={styles.teksKembali}>Kembali</Text>
        </Pressable>

        {/* Tata Letak Responsif: Web (Row) vs Mobile (Column) */}
        <View style={[styles.areaUtama, isWeb ? styles.tataLetakWeb : styles.tataLetakMobile]}>
          {/* Kolom Poster Besar */}
          <View style={[styles.wadahPoster, isWeb ? styles.wadahPosterWeb : styles.wadahPosterMobile]}>
            {detail.posterPath ? (
              <Image
                source={{ uri: detail.posterPath }}
                style={styles.gambarPoster}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.placeholderPoster}>
                <Ionicons name="film-outline" size={48} color={WARNA.teksSekunder} />
                <Text style={styles.teksPlaceholderPoster}>Data belum tersedia</Text>
              </View>
            )}

            {/* Tombol Simpan / Hapus Favorit di bawah poster */}
            <Pressable
              style={({ pressed }) => [
                styles.tombolFavorit,
                isFavorit ? styles.tombolFavoritAktif : styles.tombolFavoritPasif,
                pressed && styles.ditekan,
              ]}
              onPress={handleToggleFavorit}
            >
              <Ionicons
                name={isFavorit ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={WARNA.teksUtama}
              />
              <Text style={styles.teksTombolFavorit}>
                {isFavorit ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
              </Text>
            </Pressable>
          </View>

          {/* Kolom Informasi & Detail Teks */}
          <View style={styles.wadahDetailTeks}>
            {/* Judul & Tahun */}
            <Text style={styles.judulUtama}>{detail.judul}</Text>

            {/* Baris judul asli bila berbeda dari judul Latin yang ditampilkan */}
            {detail.judulAsli &&
              detail.judulAsli.trim().toLowerCase() !== detail.judul.trim().toLowerCase() && (
                <Text style={styles.teksJudulAsli}>
                  Judul Asli: {detail.judulAsli}
                </Text>
            )}

            <View style={styles.barisMetadata}>
              <View style={styles.badgeRating}>
                <Ionicons name="star" size={16} color={WARNA.bintang} />
                <Text style={styles.teksRating}>
                  {detail.rating > 0 ? detail.rating.toFixed(1) : '-'} / 10
                </Text>
              </View>
              <Text style={styles.titikPemisah}>•</Text>
              <Text style={styles.teksMetadata}>{detail.tahun}</Text>
              {detail.durasi && detail.durasi !== 'Data belum tersedia' && (
                <>
                  <Text style={styles.titikPemisah}>•</Text>
                  <Text style={styles.teksMetadata}>{detail.durasi}</Text>
                </>
              )}
              <Text style={styles.titikPemisah}>•</Text>
              <View style={styles.badgeJenis}>
                <Text style={styles.teksBadgeJenis}>
                  {detail.jenis === 'movie' ? 'FILM' : 'SERIAL TV'}
                </Text>
              </View>
            </View>

            {/* Daftar Chip Genre (Dapat ditekan menuju halaman eksplorasi genre terkait) */}
            {detail.genre.length > 0 && (
              <View style={styles.wadahGenreChips}>
                {detail.genre.map((g) => (
                  <ChipGenreTautan key={g.id} genre={g} jenis={detail.jenis} />
                ))}
              </View>
            )}

            {/* Panel Karakteristik Lengkap */}
            <View style={styles.panelKarakteristik}>
              <View style={styles.barisKarakteristik}>
                <Text style={styles.labelKarakteristik}>{detail.tipePembuat}:</Text>
                <Text style={styles.nilaiKarakteristik}>{detail.sutradaraAtauKreator}</Text>
              </View>

              <View style={styles.barisKarakteristik}>
                <Text style={styles.labelKarakteristik}>Status Rilis:</Text>
                <Text style={styles.nilaiKarakteristik}>{detail.status}</Text>
              </View>

              <View style={styles.barisKarakteristik}>
                <Text style={styles.labelKarakteristik}>Bahasa Asal:</Text>
                <Text style={styles.nilaiKarakteristik}>{detail.bahasaAsal}</Text>
              </View>

              <View style={styles.barisKarakteristik}>
                <Text style={styles.labelKarakteristik}>Negara Asal:</Text>
                <Text style={styles.nilaiKarakteristik}>{detail.negaraAsal}</Text>
              </View>

              {/* Khusus Serial TV: Tampilkan Jumlah Musim & Episode */}
              {detail.jenis === 'tv' && (
                <>
                  <View style={styles.barisKarakteristik}>
                    <Text style={styles.labelKarakteristik}>Jumlah Musim:</Text>
                    <Text style={styles.nilaiKarakteristik}>
                      {detail.jumlahMusim !== undefined ? `${detail.jumlahMusim} Musim` : 'Data belum tersedia'}
                    </Text>
                  </View>
                  <View style={styles.barisKarakteristik}>
                    <Text style={styles.labelKarakteristik}>Jumlah Episode:</Text>
                    <Text style={styles.nilaiKarakteristik}>
                      {detail.jumlahEpisode !== undefined ? `${detail.jumlahEpisode} Episode` : 'Data belum tersedia'}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Bagian Sinopsis */}
            <View style={styles.bagianSinopsis}>
              <Text style={styles.subjudulBagian}>Sinopsis</Text>
              <Text style={styles.teksSinopsis}>{detail.sinopsis}</Text>
              {detail.catatanSinopsis && (
                <Text style={styles.teksCatatanSinopsis}>{detail.catatanSinopsis}</Text>
              )}
            </View>

            {/* Bagian Daftar Pemeran Utama */}
            <View style={styles.bagianPemeran}>
              <Text style={styles.subjudulBagian}>Pemain Utama</Text>
              {detail.pemain.length === 0 ? (
                <Text style={styles.teksPemainKosong}>Data belum tersedia</Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.daftarPemeranScroll}
                >
                  {detail.pemain.map((aktor) => (
                    <View key={aktor.id} style={styles.kartuPemeran}>
                      <View style={styles.fotoPemeranWadah}>
                        {aktor.fotoPath ? (
                          <Image
                            source={{ uri: aktor.fotoPath }}
                            style={styles.gambarFotoPemeran}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.placeholderFotoPemeran}>
                            <Ionicons name="person" size={24} color={WARNA.teksSekunder} />
                          </View>
                        )}
                      </View>
                      <Text style={styles.namaAktor} numberOfLines={1}>
                        {aktor.nama}
                      </Text>
                      <Text style={styles.karakterAktor} numberOfLines={1}>
                        {aktor.karakter}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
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
    paddingTop: SPASI.m,
    paddingBottom: SPASI.xl * 2,
  },
  kontenTengah: {
    width: '100%',
  },
  tombolKembali: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
    marginBottom: SPASI.m,
    alignSelf: 'flex-start',
    backgroundColor: WARNA.kartu,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
    borderColor: WARNA.garisTepi,
  },
  teksKembali: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  areaUtama: {
    width: '100%',
  },
  tataLetakWeb: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPASI.xl,
  },
  tataLetakMobile: {
    flexDirection: 'column',
    gap: SPASI.l,
  },
  wadahPoster: {
    borderRadius: RADIUS.kartu,
    overflow: 'hidden',
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
  },
  wadahPosterWeb: {
    width: 320,
    flexShrink: 0,
  },
  wadahPosterMobile: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
  },
  gambarPoster: {
    width: '100%',
    aspectRatio: 2 / 3,
  },
  placeholderPoster: {
    width: '100%',
    aspectRatio: 2 / 3,
    backgroundColor: WARNA.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPASI.m,
  },
  teksPlaceholderPoster: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    marginTop: SPASI.s,
  },
  tombolFavorit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPASI.s,
    paddingVertical: SPASI.m,
    margin: SPASI.s,
    borderRadius: RADIUS.kapsul,
  },
  tombolFavoritAktif: {
    backgroundColor: '#7A1D20', // Merah gelap saat sudah tersimpan
    borderWidth: 1,
    borderColor: WARNA.aksen,
  },
  tombolFavoritPasif: {
    backgroundColor: WARNA.aksen,
  },
  teksTombolFavorit: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  wadahDetailTeks: {
    flex: 1,
  },
  judulUtama: {
    fontFamily: FONT.bold,
    fontSize: UKURAN_FONT.judulHalaman + 4,
    color: WARNA.teksUtama,
    marginBottom: SPASI.s,
    lineHeight: 32,
  },
  teksJudulAsli: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
    marginBottom: SPASI.s,
  },
  barisMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPASI.s,
    marginBottom: SPASI.m,
  },
  badgeRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  teksRating: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  titikPemisah: {
    color: WARNA.teksSekunder,
  },
  teksMetadata: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
  },
  badgeJenis: {
    backgroundColor: 'rgba(229, 72, 77, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(229, 72, 77, 0.4)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  teksBadgeJenis: {
    fontFamily: FONT.semiBold,
    fontSize: 10,
    color: WARNA.aksen,
  },
  wadahGenreChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPASI.s,
    marginBottom: SPASI.m,
  },
  chipGenre: {
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    cursor: 'pointer',
  },
  chipGenreHover: {
    backgroundColor: WARNA.placeholder,
    borderColor: WARNA.aksen,
  },
  chipGenreDitekan: {
    backgroundColor: WARNA.placeholder,
    borderColor: WARNA.aksen,
  },
  teksChipGenre: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksUtama,
  },
  panelKarakteristik: {
    backgroundColor: WARNA.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    borderRadius: RADIUS.kartu,
    padding: SPASI.m,
    marginBottom: SPASI.l,
    gap: SPASI.s,
  },
  barisKarakteristik: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPASI.s,
  },
  labelKarakteristik: {
    width: 120,
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
  },
  nilaiKarakteristik: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  bagianSinopsis: {
    marginBottom: SPASI.l,
  },
  subjudulBagian: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.judulBagian,
    color: WARNA.teksUtama,
    marginBottom: SPASI.s,
  },
  teksSinopsis: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
    lineHeight: 22,
  },
  teksCatatanSinopsis: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
    fontStyle: 'italic',
    marginTop: SPASI.s / 2,
  },
  bagianPemeran: {
    marginBottom: SPASI.l,
  },
  teksPemainKosong: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksSekunder,
  },
  daftarPemeranScroll: {
    flexDirection: 'row',
    gap: SPASI.m,
    paddingVertical: SPASI.s,
  },
  kartuPemeran: {
    width: 96,
    alignItems: 'center',
  },
  fotoPemeranWadah: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
    backgroundColor: WARNA.placeholder,
    marginBottom: SPASI.s,
    borderWidth: 1,
    borderColor: WARNA.garisTepi,
  },
  gambarFotoPemeran: {
    width: '100%',
    height: '100%',
  },
  placeholderFotoPemeran: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: WARNA.placeholder,
  },
  namaAktor: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksUtama,
    textAlign: 'center',
    width: '100%',
  },
  karakterAktor: {
    fontFamily: FONT.regular,
    fontSize: 10,
    color: WARNA.teksSekunder,
    textAlign: 'center',
    width: '100%',
  },
  ditekan: {
    opacity: 0.8,
  },
});

