// src/services/favoritStorage.ts
// Modul penyimpanan lokal untuk menyimpan, membaca, menghapus, dan memeriksa daftar tontonan favorit.
// Menggunakan @react-native-async-storage/async-storage yang kompatibel secara lintas platform (Web & Mobile).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ItemTontonan, JenisTontonan } from '@/types/tmdb';

const STORAGE_KEY = '@carifilm_favorit_v1';

/**
 * Mengambil seluruh daftar tontonan favorit yang tersimpan di AsyncStorage.
 */
export async function ambilSemuaFavorit(): Promise<ItemTontonan[]> {
  try {
    const dataJson = await AsyncStorage.getItem(STORAGE_KEY);
    if (!dataJson) return [];
    const parsed: ItemTontonan[] = JSON.parse(dataJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Gagal membaca data favorit dari AsyncStorage:', error);
    return [];
  }
}

/**
 * Menyimpan satu item tontonan ke daftar favorit.
 * Menghindari duplikasi dengan mencocokkan ID dan jenis ('movie' vs 'tv').
 */
export async function tambahFavorit(item: ItemTontonan): Promise<void> {
  try {
    const list = await ambilSemuaFavorit();
    const sudahAda = list.some((i) => i.id === item.id && i.jenis === item.jenis);
    if (!sudahAda) {
      const listBaru = [item, ...list];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(listBaru));
    }
  } catch (error) {
    console.error('Gagal menambahkan item ke favorit:', error);
    throw error;
  }
}

/**
 * Menghapus satu item dari daftar favorit berdasarkan ID dan jenisnya.
 */
export async function hapusFavorit(id: number, jenis: JenisTontonan): Promise<void> {
  try {
    const list = await ambilSemuaFavorit();
    const listBaru = list.filter((i) => !(i.id === id && i.jenis === jenis));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(listBaru));
  } catch (error) {
    console.error('Gagal menghapus item dari favorit:', error);
    throw error;
  }
}

/**
 * Memeriksa apakah sebuah tontonan sudah masuk dalam daftar favorit.
 */
export async function cekApakahFavorit(id: number, jenis: JenisTontonan): Promise<boolean> {
  try {
    const list = await ambilSemuaFavorit();
    return list.some((i) => i.id === id && i.jenis === jenis);
  } catch (error) {
    console.error('Gagal memeriksa status favorit:', error);
    return false;
  }
}

