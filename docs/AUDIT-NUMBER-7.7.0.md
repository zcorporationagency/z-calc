# Audit konversi Number (7.7.0)

Cakupan: pencarian `Number()`, `parseFloat`, `toPrecision`, `toFixed`, `toNumber` di `core`, `modules`, `lib`, `utils`, `reasoning`, `language` (sekitar 283 baris). Ini pemetaan per jalur dan uji sampel, bukan pembuktian baris demi baris.

| Jalur | Status | Catatan |
|---|---|---|
| Ekspresi rasional (`core/precision/rational.js`, `core/exact.js`) | Eksak | Number hanya dipakai bila aman. |
| Bilangan: FPB/KPK, prima, faktor | Dijaga | Input di luar batas ditolak. |
| Statistik mean/modus | Eksak pada sampel uji | Pecahan BigInt; simpangan baku memakai floating point. |
| Keuangan | Sebagian eksak | Suku efektif dan pangkat non-bulat memakai Number, hasil 12 digit. |
| Fisika, elektronika (`modules/lib/quantities.js`) | IEEE-754 | Input diubah ke Number; presisi sekitar 15-16 digit. |
| Trigonometri, grafik, kalkulus numerik | IEEE-754 | Memang metode pendekatan. |
| `core/engines/numeric.js` (`toPrecision(15)`) | Disengaja | Membuang derau biner saat Number menjadi Decimal. |
| Konversi satuan (`modules/konversi.js`) | Perlu ditinjau | Tampilan angka sangat besar kehilangan bagian desimal. Ditangani bersama faktor rasional (Phase 5). |

Keputusan: tidak ada perubahan besar pada jalur Number di fase ini.
