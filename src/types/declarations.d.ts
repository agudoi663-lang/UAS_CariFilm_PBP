// src/types/declarations.d.ts
// Deklarasi modul eksternal yang tidak memiliki paket tipe @types tersendiri di npm.

declare module 'hangul-romanization' {
  export function convert(text: string): string;
}

