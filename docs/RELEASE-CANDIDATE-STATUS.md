# Z-CALC 7.4.0 — Status Kandidat Rilis

Dokumen ini menjelaskan status artefak lokal Z-CALC 7.4.0 dan pemeriksaan yang masih memerlukan repository/CI resmi.

## Identitas kandidat

- Package: `z-calc`
- Versi metadata: `7.4.0`
- Runtime lokal yang diuji: Node.js 22.16.0
- Engine requirement: Node.js `>=22`
- Runtime dependencies: tidak ada
- Status publikasi: belum diklaim terbit di npm atau GitHub Releases

## Pemeriksaan lokal

- Full test suite: 108/108 lulus
- Syntax validation: 255/255 lulus
- Golden regression: 141/141 lulus
- Full calculation corpus: 16.128/16.128 lulus
- Full verifier input: 16.269 diproses tanpa PARTIAL, FAILED, UNEXPECTED-ERROR, atau fatal
- Quick benchmark: 2.357/2.357 lulus
- Cross-route regression: 72/72 lulus
- Performance audit: 16/16 VERIFIED
- Package consumer smoke: 254 file lulus
- Runtime dependency audit: 0 vulnerability

## Pemeriksaan yang masih diperlukan

1. Jalankan CI pada Node.js 22.x, 24.x, dan 26.x dari commit repository yang benar-benar memuat kandidat ini. Node.js 24.x dan 26.x belum diverifikasi secara langsung pada lingkungan lokal.
2. Sinkronkan source candidate ke repository Git yang benar dan pastikan ancestry, branch, HEAD, serta working tree dapat diaudit. Arsip ZIP tidak memuat direktori `.git`.
3. Jalankan kembali release guardian pada checkout repository asli. Pemeriksaan Git di repository preflight lokal hanya menguji mekanisme validator, bukan membuktikan keadaan repository upstream.
4. Buat tag `v7.4.0`, GitHub Release, dan publikasi npm hanya setelah CI dan pemeriksaan repository resmi berhasil.

## Prinsip status

Lulus pada test lokal berarti hasil tersebut dapat direproduksi pada source dan runtime yang diuji. Itu tidak otomatis berarti CI multi-Node sudah lulus, source sudah berada di repository upstream, atau paket sudah dipublikasikan.
