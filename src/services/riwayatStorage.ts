// src/services/riwayatStorage.ts
// Modul penyimpanan lokal untuk riwayat pencarian pengguna menggunakan AsyncStorage.
// Menyimpan hingga 50 kata pencarian terakhir, terurut dari yang paling baru ke lama.
// Menerapkan deduplikasi case-insensitive dan spasi ujung (pindah ke posisi teratas bila sudah ada).
// Aman terhadap kegagalan storage: jika AsyncStorage gagal, aplikasi tetap stabil dan menganggap riwayat kosong.

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@carifilm_riwayat_pencarian_v1';
const MAKS_RIWAYAT = 50;

/**
 * Mengambil seluruh daftar riwayat pencarian dari AsyncStorage.
 * Mengembalikan array kosong bila belum ada data atau terjadi kegagalan pembacaan.
 */
export async function ambilSemuaRiwayat(): Promise<string[]> {
  try {
    const dataJson = await AsyncStorage.getItem(STORAGE_KEY);
    if (!dataJson) return [];
    const parsed: unknown = JSON.parse(dataJson);
    if (!Array.isArray(parsed)) return [];
    // Pastikan seluruh elemen bertipe string non-kosong
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch (error) {
    // Sesuai aturan: jika AsyncStorage gagal, aplikasi tidak boleh error; cukup anggap riwayat kosong
    console.error('Gagal membaca riwayat pencarian dari AsyncStorage:', error);
    return [];
  }
}

/**
 * Menyimpan satu kata pencarian ke daftar riwayat.
 * Aturan perilaku:
 * 1. Abaikan kata kosong atau yang memiliki kurang dari 2 karakter.
 * 2. Case-insensitive & spasi ujung: bila kata sudah ada, pindahkan ke posisi teratas (jangan duplikat).
 * 3. Batasi total riwayat maksimal 50 kata terakhir.
 */
export async function simpanKataRiwayat(kata: string): Promise<string[]> {
  const kataBersih = kata.trim();
  if (kataBersih.length < 2) {
    return ambilSemuaRiwayat();
  }

  try {
    const listSaatIni = await ambilSemuaRiwayat();
    const kunciCari = kataBersih.toLowerCase();

    // Hapus entri lama yang cocok secara case-insensitive agar tidak duplikat
    const listTanpaDuplikat = listSaatIni.filter(
      (item) => item.trim().toLowerCase() !== kunciCari
    );

    // Sisipkan kata baru di posisi paling atas (indeks 0) dan batasi maksimal 50 item
    const listBaru = [kataBersih, ...listTanpaDuplikat].slice(0, MAKS_RIWAYAT);

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(listBaru));
    return listBaru;
  } catch (error) {
    console.error('Gagal menyimpan kata ke riwayat pencarian:', error);
    return [];
  }
}

/**
 * Menghapus satu kata tertentu dari daftar riwayat pencarian.
 */
export async function hapusSatuRiwayat(kata: string): Promise<string[]> {
  const kunciHapus = kata.trim().toLowerCase();
  try {
    const listSaatIni = await ambilSemuaRiwayat();
    const listBaru = listSaatIni.filter(
      (item) => item.trim().toLowerCase() !== kunciHapus
    );

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(listBaru));
    return listBaru;
  } catch (error) {
    console.error('Gagal menghapus kata dari riwayat pencarian:', error);
    return [];
  }
}

/**
 * Menghapus seluruh riwayat pencarian yang tersimpan.
 */
export async function hapusSemuaRiwayat(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Gagal membersihkan seluruh riwayat pencarian:', error);
  }
}
