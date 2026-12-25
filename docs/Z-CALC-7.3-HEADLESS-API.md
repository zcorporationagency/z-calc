# Z-CALC 7.3.x — Headless Public API

**Status:** referensi API aktif untuk paket Z-CALC 7.3.x, termasuk patch 7.3.1. Perubahan 7.3.1 tidak mengubah kontrak public API headless.

## 1. Public API dan packaging

- `lib/index.js` mengekspos `createZCalc()` sebagai API utama CommonJS.
- `lib/index.mjs` menyediakan entry point ESM yang setara.
- `index.d.ts` menyediakan TypeScript declarations untuk API root.
- `index.js` tetap menjadi launcher CLI ketika dieksekusi langsung; ketika di-import, entry point package mengekspos pustaka.
- Subpath konektivitas platform dan LLM tersedia secara terpisah melalui `z-calc/layer7/adapters` dan `z-calc/layer7/integrations`.
- Tidak ada storage, dashboard, terminal, maupun AI Brain yang diinisialisasi oleh `createZCalc()`.

Hanya gunakan package subpaths yang terdaftar pada `package.json#exports`. Subpath root-era `z-calc/adapters` dan `z-calc/integrations/llm` sudah dihapus pada 7.3.0 dan tidak memiliki compatibility wrapper.

## 2. Session isolation dan keamanan

- Setiap session memiliki Pipeline sendiri, termasuk `ans`, variables, user-function store, language, dan angle mode.
- Session ID divalidasi dan harus dinamespace oleh host berdasarkan platform/tenant/conversation bila aplikasi memiliki lebih dari satu pengguna atau tenant.
- `maxSessions` membatasi jumlah sesi dalam memori. Saat kapasitas tercapai, sesi baru ditolak alih-alih menghapus state sesi aktif secara diam-diam.
- `sessionTtlMs` mengakhiri sesi idle ketika ada akses API berikutnya; tidak ada background timer yang dijalankan.
- `rateLimit: { maxRequests, windowMs }` opsional menerapkan fixed-window request limit per sesi dalam memori.
- Konfigurasi per instance divalidasi ketika engine dibuat, lalu diterapkan menggunakan `AsyncLocalStorage`; konfigurasi tidak mengubah singleton global proses.
- Locale numerik juga dibatasi per eksekusi agar satu host/sesi tidak mengubah parsing milik sesi lain.
- Headless mode memaksa persistence nonaktif dan tidak menginisialisasi subsystem Storage.
- Input diperiksa tipe dan batas byte sebelum parser dijalankan. Batas BigInt, recursion, dan limit kalkulasi inti tetap berlaku.
- Pipeline sinkron tidak dapat dihentikan paksa oleh timeout JavaScript biasa. Timeout host tidak membatalkan operasi CPU-bound yang sedang berlangsung. Hard preemption membutuhkan worker thread atau child process.
- Argumen API harus berupa plain data object; getter/setter dan struktur data non-JSON ditolak.

## 3. Contoh API

### CommonJS

```js
const { createZCalc } = require('z-calc');

const calc = createZCalc({ language: 'auto', verification: true });
const result = calc.execute('what is 15% of 80', {
  sessionId: 'telegram:tenant-1:chat-42',
});

console.log(result.result.formatted); // "12"
console.log(result.verification.status);
calc.close();
```

### ESM

```js
import { createZCalc } from 'z-calc';

const calc = createZCalc({ language: 'en', verification: true });
const result = calc.execute('2 + 3', { sessionId: 'web:tenant-a:user-17' });

console.log(result.result.formatted); // "5"
calc.close();
```

`execute()` bersifat sinkron karena Pipeline inti saat ini sinkron. Menggunakan `await` tetap valid, tetapi tidak menjadikannya non-blocking.

## 4. Session isolation example

```js
const calc = createZCalc();
calc.execute('x = 10', { sessionId: 'chat:a' });
calc.execute('x = 3', { sessionId: 'chat:b' });

console.log(calc.execute('x + 1', { sessionId: 'chat:a' }).result.value); // 11
console.log(calc.execute('x + 1', { sessionId: 'chat:b' }).result.value); // 4
calc.close();
```

## 5. Batas eksekusi dan verifikasi

- `verification` aktif secara default kecuali dinonaktifkan secara eksplisit melalui opsi yang didukung.
- Status `VERIFIED` hanya digunakan ketika verifier independen yang sesuai berhasil memeriksa hasil dalam toleransi yang ditentukan.
- Tidak semua jenis soal mempunyai verifier independen. Periksa `result.verification.status`, `method`, dan informasi yang disediakan oleh hasil; jangan menganggap setiap hasil kalkulasi otomatis `VERIFIED`.
- Hasil, asumsi, unit, warnings, dan status verifikasi harus ditampilkan apa adanya oleh host. Jangan mengganti status verifier dengan klaim model bahasa.

Lihat juga [`Z-CALC-7.3-LAYER-07-GUIDE.md`](Z-CALC-7.3-LAYER-07-GUIDE.md) untuk penggunaan instance engine yang sama pada adapters dan integrations.


## 6. Structured equation results (Z-CALC 7.6.0)

For equation-solving results, `result.kind` is `roots` and `result.value` contains the complete set of returned solutions rather than only the first displayed root. Real roots are JSON numbers; complex roots are objects shaped as `{ re, im }`. `result.formatted` remains the presentation string and should be used for human-readable output. The `unit` field is `null` when the formatted result already contains the unit text, preventing clients from appending the same unit twice (for example, a composite age such as `81 tahun 4 bulan 6 hari`).

This result shape is intentionally separate from the pipeline's internal scalar answer register: API consumers should read the complete solution set from `result.value` and should not infer completeness from `result.formatted` alone. Always check `verification.status` and any completeness metadata for the scope actually proven by the solver.
