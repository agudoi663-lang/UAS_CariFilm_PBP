// src/app/_layout.tsx
// Root layout aplikasi CariFilm:
// 1. Memuat font Google Inter (Inter_400Regular, Inter_600SemiBold, Inter_700Bold).
// 2. Mencegah layar splash hilang sebelum font selesai dimuat.
// 3. Mengatur tata letak adaptif: Navbar atas di Web (>= 768px) dan Bottom Navigation Bar di Mobile (< 768px).

import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Ionicons } from '@expo/vector-icons';
import { NavbarWeb } from '@/components/NavbarWeb';
import { FONT, LAYOUT, SPASI, WARNA } from '@/constants/tema';

// Mencegah splash screen tertutup otomatis
SplashScreen.preventAutoHideAsync().catch(() => {});

interface NavTabMobile {
  judul: string;
  rute: string;
  ikonAktif: keyof typeof Ionicons.glyphMap;
  ikonPasif: keyof typeof Ionicons.glyphMap;
}

const TABS_MOBILE: NavTabMobile[] = [
  { judul: 'Beranda', rute: '/', ikonAktif: 'home', ikonPasif: 'home-outline' },
  { judul: 'Cari', rute: '/search', ikonAktif: 'search', ikonPasif: 'search-outline' },
  { judul: 'Favorit', rute: '/favorit', ikonAktif: 'bookmark', ikonPasif: 'bookmark-outline' },
  { judul: 'Tentang', rute: '/tentang', ikonAktif: 'information-circle', ikonPasif: 'information-circle-outline' },
];

export default function RootLayout() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const pathname = usePathname();

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={WARNA.aksen} />
      </View>
    );
  }

  const isWeb = width >= LAYOUT.breakpointWeb;

  const apakahTabAktif = (rute: string) => {
    if (rute === '/') return pathname === '/';
    return pathname.startsWith(rute);
  };

  return (
    <SafeAreaProvider>
      <View style={styles.wadahAplikasi}>
        <StatusBar style="light" />

        {/* Tampilan Header Navbar Khusus Layar Lebar (Web) */}
        {isWeb && <NavbarWeb />}

        {/* Area Rute Konten Utama */}
        <View style={styles.areaKonten}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: WARNA.latar },
              animation: 'fade',
            }}
          />
        </View>

        {/* Tampilan Bottom Navigation Bar Khusus Layar Ponsel (Mobile) */}
        {!isWeb && (
          <SafeAreaView edges={['bottom']} style={styles.bottomNavContainer}>
            <View style={styles.bottomNav}>
              {TABS_MOBILE.map((tab) => {
                const aktif = apakahTabAktif(tab.rute);
                return (
                  <Pressable
                    key={tab.rute}
                    style={({ pressed }) => [
                      styles.tabItem,
                      pressed && styles.tabItemDitekan,
                    ]}
                    onPress={() => router.push(tab.rute as never)}
                  >
                    <Ionicons
                      name={aktif ? tab.ikonAktif : tab.ikonPasif}
                      size={20}
                      color={aktif ? WARNA.aksen : WARNA.teksSekunder}
                    />
                    <Text
                      style={[
                        styles.teksTab,
                        aktif ? styles.teksTabAktif : styles.teksTabPasif,
                      ]}
                    >
                      {tab.judul}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </SafeAreaView>
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  wadahAplikasi: {
    flex: 1,
    backgroundColor: WARNA.latar,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: WARNA.latar,
    alignItems: 'center',
    justifyContent: 'center',
  },
  areaKonten: {
    flex: 1,
    backgroundColor: WARNA.latar,
  },
  bottomNavContainer: {
    backgroundColor: WARNA.kartu,
    borderTopWidth: 1,
    borderTopColor: WARNA.garisTepi,
  },
  bottomNav: {
    flexDirection: 'row',
    height: 56,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: SPASI.s,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 2,
  },
  tabItemDitekan: {
    opacity: 0.7,
  },
  teksTab: {
    fontFamily: FONT.semiBold,
    fontSize: 11,
  },
  teksTabAktif: {
    color: WARNA.aksen,
  },
  teksTabPasif: {
    color: WARNA.teksSekunder,
  },
});
