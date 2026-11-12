// src/components/NavbarWeb.tsx
// Navigasi bagian atas khusus tampilan layar lebar (Web / Desktop >= 768px).
// Menampilkan logo CariFilm dan tautan navigasi utama yang diletakkan di tengah dengan batas maksimal 1200px.

import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FONT, LAYOUT, RADIUS, SPASI, UKURAN_FONT, WARNA } from '@/constants/tema';

interface NavItem {
  judul: string;
  rute: string;
  ikon: keyof typeof Ionicons.glyphMap;
}

const DAFTAR_MENU: NavItem[] = [
  { judul: 'Beranda', rute: '/', ikon: 'home-outline' },
  { judul: 'Pencarian', rute: '/search', ikon: 'search-outline' },
  { judul: 'Favorit', rute: '/favorit', ikon: 'bookmark-outline' },
  { judul: 'Tentang', rute: '/tentang', ikon: 'information-circle-outline' },
];

export function NavbarWeb() {
  const router = useRouter();
  const pathname = usePathname();

  const apakahAktif = (rute: string) => {
    if (rute === '/') return pathname === '/';
    return pathname.startsWith(rute);
  };

  return (
    <View style={styles.header}>
      <View style={styles.wadahTengah}>
        {/* Logo CariFilm */}
        <Pressable
          style={({ pressed }) => [styles.logoArea, pressed && styles.ditekan]}
          onPress={() => router.push('/')}
        >
          <View style={styles.logoIkon}>
            <Ionicons name="film" size={20} color={WARNA.aksen} />
          </View>
          <Text style={styles.teksLogo}>
            Cari<Text style={styles.teksLogoAksen}>Film</Text>
          </Text>
        </Pressable>

        {/* Tautan Navigasi */}
        <View style={styles.menuArea}>
          {DAFTAR_MENU.map((menu) => {
            const aktif = apakahAktif(menu.rute);
            return (
              <Pressable
                key={menu.rute}
                style={({ pressed }) => [
                  styles.tombolMenu,
                  aktif && styles.tombolMenuAktif,
                  pressed && styles.ditekan,
                ]}
                onPress={() => router.push(menu.rute as never)}
              >
                <Ionicons
                  name={menu.ikon}
                  size={16}
                  color={aktif ? WARNA.aksen : WARNA.teksSekunder}
                />
                <Text
                  style={[
                    styles.teksMenu,
                    aktif ? styles.teksMenuAktif : styles.teksMenuPasif,
                  ]}
                >
                  {menu.judul}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
    backgroundColor: WARNA.kartu,
    borderBottomWidth: 1,
    borderBottomColor: WARNA.garisTepi,
    alignItems: 'center',
    paddingHorizontal: SPASI.m,
    zIndex: 100,
  },
  wadahTengah: {
    width: '100%',
    maxWidth: LAYOUT.lebarMaksWeb,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
  },
  logoIkon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(229, 72, 77, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 72, 77, 0.3)',
  },
  teksLogo: {
    fontFamily: FONT.bold,
    fontSize: 20,
    color: WARNA.teksUtama,
    letterSpacing: 0.5,
  },
  teksLogoAksen: {
    color: WARNA.aksen,
  },
  menuArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPASI.s,
  },
  tombolMenu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: SPASI.s,
    paddingHorizontal: SPASI.m,
    borderRadius: RADIUS.kapsul,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tombolMenuAktif: {
    backgroundColor: 'rgba(229, 72, 77, 0.1)',
    borderColor: 'rgba(229, 72, 77, 0.3)',
  },
  teksMenu: {
    fontFamily: FONT.semiBold,
    fontSize: UKURAN_FONT.isi,
  },
  teksMenuAktif: {
    color: WARNA.aksen,
  },
  teksMenuPasif: {
    color: WARNA.teksSekunder,
  },
  ditekan: {
    opacity: 0.8,
  },
});

