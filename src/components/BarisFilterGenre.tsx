// src/components/BarisFilterGenre.tsx
// Kontrol urutan (A-Z, Z-A, Tahun), pemilih tahun rilis, dan tombol Acak di halaman eksplorasi genre.
// Sesuai aturan: pengelompokan per tahun dilakukan terlebih dahulu, lalu urutan diterapkan di dalam tiap kelompok tahun.

import { FONT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';
import { UrutanFilter } from '@/types/tmdb';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface BarisFilterGenreProps {
  urutanAktif: UrutanFilter;
  onPilihUrutan: (urutan: UrutanFilter) => void;
  tahunAktif: string;
  onPilihTahun: (tahun: string) => void;
  onAcak: () => void;
  loadingAcak?: boolean;
}

const DAFTAR_URUTAN: { id: UrutanFilter; label: string; ikon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'tahun', label: 'Tahun Terbaru', ikon: 'calendar-outline' },
  { id: 'a-z', label: 'A – Z', ikon: 'arrow-down-outline' },
  { id: 'z-a', label: 'Z – A', ikon: 'arrow-up-outline' },
];

const DAFTAR_TAHUN = [
  { id: 'semua', label: 'Semua Tahun' },
  { id: '2026', label: '2026' },
  { id: '2025', label: '2025' },
  { id: '2024', label: '2024' },
  { id: '2023', label: '2023' },
  { id: '2022', label: '2022' },
  { id: '2021', label: '2021' },
  { id: '2020', label: '2020' },
  { id: '2019', label: '2019' },
];

export function BarisFilterGenre({
  urutanAktif,
  onPilihUrutan,
  tahunAktif,
  onPilihTahun,
  onAcak,
  loadingAcak,
}: BarisFilterGenreProps) {
  return (
    <View style={styles.wadahUtama}>
      {/* Baris Atas: Tombol Urutan dan Tombol Acak */}
      <View style={styles.barisAtas}>
        <View style={styles.kelompokUrutan}>
          {DAFTAR_URUTAN.map((u) => {
            const aktif = u.id === urutanAktif;
            return (
              <Pressable
                key={u.id}
                style={({ pressed }) => [
                  styles.tombolUrutan,
                  aktif ? styles.tombolUrutanAktif : styles.tombolUrutanPasif,
                  pressed && styles.ditekan,
                ]}
                onPress={() => onPilihUrutan(u.id)}
              >
                <Ionicons
                  name={u.ikon}
                  size={14}
                  color={aktif ? WARNA.teksUtama : WARNA.teksSekunder}
                />
                <Text
                  style={[
                    styles.teksUrutan,
                    aktif ? styles.teksUrutanAktif : styles.teksUrutanPasif,
                  ]}
                >
                  {u.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Tombol Acak (Highlight Aksen) */}
        <Pressable
          style={({ pressed }) => [
            styles.tombolAcak,
            loadingAcak && styles.tombolAcakLoading,
            pressed && styles.ditekan,
          ]}
          onPress={onAcak}
          disabled={loadingAcak}
        >
          {loadingAcak ? (
            <ActivityIndicator size="small" color={WARNA.teksUtama} />
          ) : (
            <Ionicons name="dice-outline" size={18} color={WARNA.teksUtama} />
          )}
          <Text style={styles.teksAcak}>
            {loadingAcak ? 'Mengacak...' : 'Tontonan Acak'}
          </Text>
        </Pressable>
      </View>

      {/* Baris Bawah: Pemilih Tahun Geser Horizontal */}
      <View style={styles.barisTahun}>
        <Text style={styles.labelTahun}>Filter Tahun:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.daftarTahunContainer}
        >
          {DAFTAR_TAHUN.map((th) => {
            const aktif = th.id === tahunAktif;
            return (
              <Pressable
                key={th.id}
                style={({ pressed }) => [
                  styles.chipTahun,
                  aktif ? styles.chipTahunAktif : styles.chipTahunPasif,
                  pressed && styles.ditekan,
                ]}
                onPress={() => onPilihTahun(th.id)}
              >
                <Text
                  style={[
                    styles.teksChipTahun,
                    aktif ? styles.teksChipTahunAktif : styles.teksChipTahunPasif,
                  ]}
                >
                  {th.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wadahUtama: {
    width: '100%',
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.kartu,
    borderColor: WARNA.garisTepi,
    borderWidth: 1,
    padding: SPASI.m,
    marginBottom: SPASI.m,
    gap: SPASI.m,
  },
  barisAtas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPASI.s,
  },
  kelompokUrutan: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPASI.s,
  },
  tombolUrutan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
  },
  tombolUrutanAktif: {
    backgroundColor: WARNA.aksen,
    borderColor: WARNA.aksen,
  },
  tombolUrutanPasif: {
    backgroundColor: WARNA.latar,
    borderColor: WARNA.garisTepi,
  },
  teksUrutan: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
  },
  teksUrutanAktif: {
    color: WARNA.teksUtama,
  },
  teksUrutanPasif: {
    color: WARNA.teksSekunder,
  },
  tombolAcak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: WARNA.aksen,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
  },
  tombolAcakLoading: {
    opacity: 0.7,
  },
  teksAcak: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
    color: WARNA.teksUtama,
  },
  barisTahun: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
  },
  labelTahun: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.keterangan,
    color: WARNA.teksSekunder,
  },
  daftarTahunContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
  },
  chipTahun: {
    paddingVertical: 4,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
  },
  chipTahunAktif: {
    backgroundColor: 'rgba(229, 72, 77, 0.2)',
    borderColor: WARNA.aksen,
  },
  chipTahunPasif: {
    backgroundColor: WARNA.latar,
    borderColor: WARNA.garisTepi,
  },
  teksChipTahun: {
    fontFamily: FONT.regular,
    fontSize: UKURAN_FONT.keterangan,
  },
  teksChipTahunAktif: {
    color: WARNA.aksen,
    fontFamily: FONT.semiBold,
  },
  teksChipTahunPasif: {
    color: WARNA.teksSekunder,
  },
  ditekan: {
    opacity: 0.8,
  },
});
