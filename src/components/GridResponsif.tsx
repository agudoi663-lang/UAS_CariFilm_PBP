// src/components/GridResponsif.tsx
// Wadah daftar kartu grid yang otomatis menyesuaikan 4 kolom di Web (maksimal 1200px) dan 2 kolom di Mobile.
// Menggunakan useWindowDimensions untuk menentukan lebar layar secara dinamis dan responsif.

import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { LAYOUT, SPASI } from '@/constants/tema';
import { ItemTontonan } from '@/types/tmdb';
import { KartuTontonan } from './KartuTontonan';

interface GridResponsifProps {
  items?: ItemTontonan[];
  children?: React.ReactNode;
  onItemPress?: (item: ItemTontonan) => void;
}

export function GridResponsif({ items, children, onItemPress }: GridResponsifProps) {
  const { width } = useWindowDimensions();
  const isWeb = width >= LAYOUT.breakpointWeb;
  const jumlahKolom = isWeb ? 4 : 2;

  // Hitung lebar kartu berdasarkan lebar wadah dan gap
  // Di web, batasi lebar maksimal 1200px dan pusatkan ke tengah
  const lebarKonten = isWeb ? Math.min(width - SPASI.xl * 2, LAYOUT.lebarMaksWeb) : width - SPASI.m * 2;
  const totalGap = SPASI.m * (jumlahKolom - 1);
  const lebarKolom = Math.floor((lebarKonten - totalGap) / jumlahKolom);

  return (
    <View style={styles.luar}>
      <View style={[styles.grid, { maxWidth: LAYOUT.lebarMaksWeb, gap: SPASI.m }]}>
        {items
          ? items.map((item) => (
              <View key={`${item.jenis}-${item.id}`} style={{ width: lebarKolom }}>
                <KartuTontonan
                  item={item}
                  onPress={onItemPress ? () => onItemPress(item) : undefined}
                />
              </View>
            ))
          : children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  luar: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
});

