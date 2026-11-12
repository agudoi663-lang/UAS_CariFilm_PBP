// src/hooks/useDebounce.ts
// Custom hook untuk menunda perubahan nilai input selama waktu tertentu (default 400 ms).
// Digunakan pada kolom pencarian agar panggilan API tidak dieksekusi pada setiap ketukan huruf.

import { useEffect, useState } from 'react';

export function useDebounce<T>(value: T, delayMs = 400): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    // Bersihkan timeout jika nilai berubah sebelum jeda selesai
    return () => {
      clearTimeout(handler);
    };
  }, [value, delayMs]);

  return debouncedValue;
}

