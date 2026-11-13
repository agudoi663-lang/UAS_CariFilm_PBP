// src/services/favoritStorage.ts
// Modul penyimpanan lokal untuk menyimpan, membaca, menghapus, dan memeriksa daftar tontonan favorit.
// Menggunakan @react-native-async-storage/async-storage yang kompatibel secara lintas platform (Web & Mobile).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ItemTontonan, JenisTontonan } from '@/types/tmdb';
import { pilihJudulLatin } from '@/utils/latinHelper';

const STORAGE_KEY = '@carifilm_favorit_v1';

/**
 * Mengambil seluruh daftar tontonan favorit yang tersimpan di AsyncStorage.
 */
export async function ambilSemuaFavorit(): Promise<ItemTontonan[]> {
  try {
    const dataJson = await AsyncStorage.getItem(STORAGE_KEY);
    if (!dataJson) return [];
    const parsed: ItemTontonan[] = JSON.parse(dataJson);
    if (!Array.isArray(parsed)) return [];
    // Pastikan seluruh judul yang tersimpan tetap tampil dalam huruf Latin saat dimuat
    return parsed.map((item) => ({
      ...item,
      judul: pilihJudulLatin(item.judul, null, item.judul),
    }));
  } catch (error) {
    console.error('Gagal membaca data favorit dari AsyncStorage:', error);
    return [];
  }
}

/**
 * Menyimpan satu item tontonan ke daftar favorit.
 * Menghindari duplikasi dengan mencocokkan ID dan jenis ('movie' vs 'tv').
 * Memastikan judul yang disimpan selalu menggunakan huruf Latin (ABC).
 */
export async function tambahFavorit(item: ItemTontonan): Promise<void> {
  try {
    const itemLatin: ItemTontonan = {
      ...item,
      judul: pilihJudulLatin(item.judul, null, item.judul),
    };
    const list = await ambilSemuaFavorit();
    const sudahAda = list.some((i) => i.id === itemLatin.id && i.jenis === itemLatin.jenis);
    if (!sudahAda) {
      const listBaru = [itemLatin, ...list];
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

