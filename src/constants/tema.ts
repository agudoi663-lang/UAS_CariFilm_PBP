// src/constants/tema.ts
// Satu-satunya sumber warna, tipografi, ukuran font, spasi kelipatan 8, radius sudut, dan batas lebar layar.
// Komponen tidak boleh menulis warna hex atau ukuran secara hardcoded; selalu impor dari sini.

export const WARNA = {
  latar: "#0F1115",        // latar belakang utama seluruh layar
  kartu: "#1A1D24",        // kartu poster, kotak input, navbar, panel informasi
  garisTepi: "#2A2E37",    // border kartu, pemisah bagian, garis tepi input/chip pasif
  teksUtama: "#F2F4F8",    // judul halaman, judul film, teks utama
  teksSekunder: "#9AA3B2", // tahun rilis, label, keterangan, tab tidak aktif
  aksen: "#E5484D",        // tab/chip aktif, tombol utama, tombol Acak, tombol Coba Lagi
  bintang: "#F2B705",      // ikon bintang rating
  placeholder: "#3A3F4B",  // pengganti poster atau foto pemeran yang kosong
} as const;

export const FONT = {
  regular: "Inter_400Regular",   // sinopsis, teks deskripsi, input pencarian
  semiBold: "Inter_600SemiBold", // judul kartu, label tombol kapsul, sub-judul
  bold: "Inter_700Bold",         // judul halaman utama, header kelompok tahun
} as const;

export const UKURAN_FONT = {
  judulHalaman: 24,
  judulBagian: 18,
  judulKartu: 14,
  isi: 14,
  keterangan: 12,
} as const;

export const SPASI = {
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
} as const;

export const RADIUS = {
  kartu: 12,
  kapsul: 999,
} as const;

export const LAYOUT = {
  lebarMaksWeb: 1200, // lebar maksimal konten di Web (ditaruh di tengah)
  breakpointWeb: 768, // di atas ini 4 kolom, di bawahnya 2 kolom
} as const;

