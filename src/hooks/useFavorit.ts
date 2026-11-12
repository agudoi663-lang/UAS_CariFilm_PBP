// src/hooks/useFavorit.ts
// Custom hook pengelola state favorit yang tersinkronisasi dengan AsyncStorage.
// Digunakan di halaman detail untuk tombol simpan/hapus, serta di halaman favorit (/favorit).

import { useCallback, useEffect, useState } from 'react';
import { ItemTontonan, JenisTontonan } from '@/types/tmdb';
import {
  ambilSemuaFavorit,
  hapusFavorit,
  tambahFavorit,
} from '@/services/favoritStorage';

export function useFavorit() {
  const [daftarFavorit, setDaftarFavorit] = useState<ItemTontonan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const muatFavorit = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ambilSemuaFavorit();
      setDaftarFavorit(data);
    } catch (error) {
      console.error('Gagal memuat favorit di hook:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatFavorit();
  }, [muatFavorit]);

  const cekStatusFavorit = useCallback(
    (id: number, jenis: JenisTontonan) => {
      return daftarFavorit.some((i) => i.id === id && i.jenis === jenis);
    },
    [daftarFavorit]
  );

  const toggleFavorit = useCallback(
    async (item: ItemTontonan): Promise<boolean> => {
      const sudahAda = daftarFavorit.some((i) => i.id === item.id && i.jenis === item.jenis);
      if (sudahAda) {
        await hapusFavorit(item.id, item.jenis);
        setDaftarFavorit((prev) => prev.filter((i) => !(i.id === item.id && i.jenis === item.jenis)));
        return false;
      } else {
        await tambahFavorit(item);
        setDaftarFavorit((prev) => [item, ...prev]);
        return true;
      }
    },
    [daftarFavorit]
  );

  return {
    daftarFavorit,
    loading,
    muatFavorit,
    cekStatusFavorit,
    toggleFavorit,
  };
}
