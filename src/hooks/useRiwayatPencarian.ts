// src/hooks/useRiwayatPencarian.ts
// Custom hook pengelola riwayat pencarian lokal yang tersinkronisasi dengan AsyncStorage.
// Digunakan di halaman pencarian (/search) untuk menampilkan saran riwayat, menambah, menghapus, atau membersihkan riwayat.

import { useCallback, useEffect, useState } from 'react';
import {
  ambilSemuaRiwayat,
  hapusSatuRiwayat,
  hapusSemuaRiwayat,
  simpanKataRiwayat,
} from '@/services/riwayatStorage';

export function useRiwayatPencarian() {
  const [riwayat, setRiwayat] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Memuat riwayat dari penyimpanan lokal saat komponen diinisialisasi
  const muatRiwayat = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ambilSemuaRiwayat();
      setRiwayat(data);
    } catch {
      // Jika AsyncStorage gagal, anggap riwayat kosong agar aplikasi tetap stabil
      setRiwayat([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatRiwayat();
  }, [muatRiwayat]);

  // Menyimpan kata pencarian baru atau memindahkannya ke posisi teratas
  const tambahRiwayat = useCallback(async (kata: string) => {
    if (!kata || kata.trim().length < 2) return;
    try {
      const listBaru = await simpanKataRiwayat(kata);
      setRiwayat(listBaru);
    } catch {
      // Abaikan kegagalan AsyncStorage agar UI tidak terganggu
    }
  }, []);

  // Menghapus satu entri riwayat tertentu
  const hapusRiwayat = useCallback(async (kata: string) => {
    try {
      const listBaru = await hapusSatuRiwayat(kata);
      setRiwayat(listBaru);
    } catch {
      // Abaikan kegagalan AsyncStorage
    }
  }, []);

  // Menghapus seluruh riwayat yang tersimpan
  const bersihkanSemuaRiwayat = useCallback(async () => {
    try {
      await hapusSemuaRiwayat();
      setRiwayat([]);
    } catch {
      // Abaikan kegagalan AsyncStorage
    }
  }, []);

  return {
    riwayat,
    loading,
    muatRiwayat,
    tambahRiwayat,
    hapusRiwayat,
    bersihkanSemuaRiwayat,
  };
}
