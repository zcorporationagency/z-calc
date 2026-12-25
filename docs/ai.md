# Z-CALC 6.2.0 — AI Brain

Dokumen ini menjelaskan fitur AI pada Z-CALC 6.2.0. AI merupakan lapisan opsional di atas engine matematika lokal. Z-CALC tetap dapat dipakai tanpa API key dan tanpa koneksi internet untuk semua input yang sudah dipahami engine lokal.

## 1. Prinsip kerja

**Local First, AI When Needed.** Setiap input lebih dahulu masuk ke pipeline lokal. Jika pipeline berhasil, hasil langsung diberikan oleh engine Z-CALC dan AI tidak dipanggil. Jika input berupa bahasa alami yang belum dipahami setelah klarifikasi lokal tidak berlaku, AI Brain dapat membantu memahami maksud dan mengorkestrasi tool lokal—hanya bila pengguna sudah mengaktifkannya secara eksplisit. Hasil terjemahan diproses sekali oleh engine lokal, lalu objek hasil yang sama ditampilkan tanpa kalkulasi ulang. Input yang jelas-jelas tidak valid, kosong, atau terlalu panjang tidak otomatis dikirim ke AI.

AI Brain bukan mesin hitung dan tidak menyusun penjelasan hasil. AI fallback nonaktif secara default dan hanya berjalan setelah pengguna menjalankan `ai on`; konfigurasi lama yang pernah menyimpan `enabled=true` dimigrasikan menjadi nonaktif agar provider tidak dipanggil tanpa pilihan ulang. Ia bertugas sebagai:

- **Language Bridge:** menerjemahkan permintaan bahasa alami menjadi input matematika yang jelas.
- **Central Orchestrator:** menentukan tool lokal yang diperlukan dan mengatur beberapa pemanggilan tool secara berurutan.
- **Context Handler:** memakai konteks riwayat terbatas untuk memahami rujukan seperti “hasil tadi”.
- **Experience Logger:** secara opsional mencatat metadata minimum untuk diagnosis lokal; log bukan proses training.

Semua hasil numerik berasal dari `calculator.solve` dan pipeline/evaluator Z-CALC. AI tidak diberi akses bebas ke terminal, shell, filesystem, `require()`, atau eksekusi kode. Tool hanya dapat dipanggil jika terdaftar di Tool Registry dan lolos validasi controller. Setelah tool sukses, objek run lokal yang sama dipakai CLI untuk menampilkan hasil; engine tidak dijalankan ulang hanya untuk tampilan.

## Bahasa AI Brain (Indonesia / English)

AI Brain mengikuti router bahasa aktif (`lang:id` atau `lang:en`). Dalam mode English, system prompt dan fallback JSON memakai instruksi berbahasa Inggris; pertanyaan klarifikasi, deteksi `NOT_SUPPORTED`, pesan error, status, dan pengaturan AI juga ditampilkan dalam bahasa Inggris. Mode Indonesia tetap memakai prompt dan pesan Indonesia. `ask()` menerima opsi `{ language: "en" | "id", fallbackReason }`; bila bahasa tidak diberikan, bahasa diambil dari `pipeline.getLanguage()`. `fallbackReason` adalah kategori metadata yang dibatasi (`unknown_intent`, `unsupported_domain`, `ambiguous_input`, `parser_failure`, `missing_data`, `unit_mismatch`, atau `conflicting_values`), bukan teks bebas.

Contoh mengaktifkan English:

```text
lang:en
angka en
aisetting provider openrouter
aisetting model <MODEL_ID>
aisetting key
ai test
ai on
```

Pengaturan bahasa input dan format angka berdiri sendiri: gunakan `angka en` agar `1.25` dibaca sebagai desimal internasional; tanpa itu, format angka mengikuti pengaturan lokal yang sedang aktif. Model harus mendukung function/tool calling (atau mode teks JSON fallback). API key dan akses provider tetap dibutuhkan untuk pemakaian nyata.

## 2. Alur permintaan

```text
Input pengguna
   |
   v
Pipeline lokal Z-CALC ---- berhasil ----> Hasil engine lokal
   |
   +---- belum dipahami / bahasa alami
                  |
                  v
             AI Brain
                  |
          provider adapter
                  |
          model + tool calls
                  |
          Tool Controller
                  |
             Tool Registry
                  |
          pipeline / modul lokal
                  |
          run lokal + status ringkas
                  |
          CLI menampilkan hasil engine
```

AI memakai satu tool utama (`calculator.solve`) dan berusaha menggabungkan operasi terkait menjadi satu ekspresi. Jika input gagal dipahami engine, model dapat melakukan revisi terbatas sampai permintaan selesai atau batas orkestrasi tercapai. Jika informasi penting belum jelas, AI seharusnya meminta klarifikasi dan tidak menebak.

## 3. Provider dan endpoint

Implementasi saat ini memakai format **OpenAI-compatible Chat Completions** dengan dukungan tool calling. Provider yang disediakan:

| Provider | Endpoint bawaan |
|---|---|
| `openrouter` | `https://openrouter.ai/api/v1/chat/completions` |
| `openai` | `https://api.openai.com/v1/chat/completions` |
| `nvidia` | `https://integrate.api.nvidia.com/v1/chat/completions` |
| `openai-compatible` | Endpoint kompatibel yang ditentukan pengguna |
| `custom` | Endpoint kompatibel yang ditentukan pengguna |

Mengubah provider ke `openrouter`, `openai`, atau `nvidia` akan mengisi endpoint bawaan provider tersebut. Setelah itu endpoint tetap dapat diganti manual. Provider harus mendukung endpoint Chat Completions dan tool/function calling untuk orkestrasi penuh. Tidak semua model pada suatu provider mendukung tool calling.

**Catatan:** provider NVIDIA langsung dan model NVIDIA yang diakses melalui OpenRouter merupakan dua jalur berbeda. Jika memilih `openrouter`, gunakan API key OpenRouter dan model ID yang tersedia di katalog OpenRouter. Jika memilih `nvidia`, gunakan API key NVIDIA dan model ID yang tersedia di NVIDIA API Catalog. Nama model/ketersediaan dapat berubah; periksa katalog provider sebelum mengatur model.

## 4. Model

Model ID adalah nama persis dari katalog provider, bukan nama bebas. Contoh model yang disiapkan sebagai nilai awal OpenRouter:

`nvidia/nemotron-3-ultra-550b-a55b:free`

Nilai awal tersebut hanya konfigurasi awal, bukan jaminan model selalu tersedia, gratis, atau mendukung tool calling. Gunakan `ai models` untuk melihat model yang sedang dikonfigurasi dan periksa katalog provider untuk pilihan terbaru.

## 5. API key dan penyimpanan

API key dimasukkan dengan `aisetting key`; Z-CALC meminta key melalui prompt tersembunyi dan tidak menerima key sebagai argumen command. Key disimpan terpisah dari database pengaturan di direktori data Z-CALC, pada file `ai/ai-key.json` dengan izin file terbatas (`0600` bila sistem operasi mendukungnya). Key tidak ditampilkan kembali oleh `ai status` dan tidak ditulis ke log AI.

Jangan membagikan terminal/sesi saat mengetik key. Jangan pernah menaruh key dalam argumen command, karena argumen proses dapat terlihat oleh pengguna lokal lain. Untuk menghapus key gunakan `aisetting key clear`. Jangan memasukkan key ke source code atau commit repository.

## 6. Perintah AI

| Perintah | Fungsi |
|---|---|
| `aisetting` | Menampilkan pusat pengaturan AI dan nilai aktif |
| `aisetting provider <nama>` | Memilih provider |
| `aisetting endpoint <URL>` | Mengatur endpoint Chat Completions |
| `aisetting model <MODEL_ID>` | Memilih model |
| `aisetting key` | Meminta API key melalui prompt tersembunyi dan menyimpannya |
| `aisetting key clear` | Menghapus API key lokal |
| `aisetting timeout <ms>` | Mengatur timeout 1.000–300.000 ms |
| `aisetting temperature <0-2>` | Mengatur temperature |
| `aisetting max_tokens <64-16000>` | Batas token keluaran model |
| `aisetting max_steps <1-20>` | Batas putaran orkestrasi |
| `aisetting max_tool_calls <1-50>` | Batas total pemanggilan tool per permintaan |
| `aisetting logs on|off` | Mengaktifkan/menonaktifkan log pengalaman |
| `aisetting on|off` | Mengaktifkan/menonaktifkan AI fallback |
| `ai status` | Melihat status konfigurasi |
| `ai test` | Menguji koneksi dan kredensial provider |
| `ai models` | Melihat provider dan model aktif |
| `ai logs` | Melihat 10 entri log terbaru |
| `ai logs clear` | Menghapus log AI |
| `ai on` / `ai off` | Mengaktifkan/menonaktifkan AI fallback (nonaktif secara default) |
| `failures status|on|off|list|clear` | Mengelola contoh input gagal lokal; perekaman teks nonaktif secara default dan hanya di perangkat ini |

Contoh konfigurasi OpenRouter:

```text
aisetting provider openrouter
aisetting model nvidia/nemotron-3-ultra-550b-a55b:free
aisetting key
ai test
```

## 7. Parameter model dan orkestrasi

- **Timeout:** waktu maksimum menunggu satu permintaan provider. Jika terlampaui, permintaan dibatalkan.
- **Temperature:** mengatur variasi keluaran model. Nilai rendah dipakai sebagai default agar respons lebih konsisten.
- **Max tokens:** batas token keluaran model per putaran; default 256 karena AI hanya menerjemahkan input.
- **Max steps:** jumlah putaran model/tool maksimum; default 3.
- **Max tool calls:** jumlah pemanggilan tool maksimum; default 3.
- **Efisiensi:** satu schema tool dikirim, prompt sistem dipadatkan, hasil tool yang dikirim balik hanya status/error singkat, dan request tidak diulang untuk mencoba `tool_choice` tambahan. Default lama dimigrasikan ke 256 token, 3 langkah, 3 pemanggilan tool, temperature 0, dan log nonaktif bila nilainya masih sama dengan default versi sebelumnya. Penggunaan token ditampilkan bila provider mengirim data usage; jika provider hanya mengirim token prompt dan completion, total dihitung dari penjumlahan keduanya. Jumlah request juga mencakup request awal yang ditolak karena tidak mendukung tool calling sebelum fallback.

Batas orkestrasi mencegah loop tanpa akhir dan penggunaan API berlebihan. Parameter yang diterima provider dapat berbeda; provider yang tidak mendukung suatu parameter bisa menolak permintaan.

## 8. Tool Registry

Tool yang tersedia pada implementasi ini:

| Tool | Fungsi |
|---|---|
| `calculator.solve` | Menjalankan input melalui pipeline dan engine lokal |

Daftar modul tidak dikirim sebagai schema tool. Riwayat maksimal tiga hasil hanya ditambahkan ke prompt ketika input secara eksplisit merujuk konteks sebelumnya.

Penambahan kemampuan AI dilakukan dengan membuat modul/tool JavaScript yang jelas kontraknya, lalu mendaftarkannya di Tool Registry. Brain hanya melihat schema tool yang terdaftar. Tool Controller memvalidasi nama dan bentuk argumen serta membatasi jumlah panggilan. Menambah file modul biasa ke `modules/` tetap membuat modul itu tersedia untuk router lokal; agar dapat dipanggil langsung oleh Brain sebagai tool tersendiri, kapabilitasnya harus didaftarkan.

## 9. Memory, log, dan dataset

Riwayat kalkulasi Z-CALC, konteks sesi, log AI, dan dataset benchmark adalah hal berbeda:

- **History/session:** data lokal untuk fitur riwayat dan rujukan percakapan.
- **AI logs:** metadata provider/model, panjang input (bukan isi input), tool yang dipakai, status, pemakaian token, durasi, error type, dan kategori `fallbackReason` yang diizinkan. Maksimal 500 entri disimpan lokal. Log nonaktif secara default dan dapat diaktifkan atau dihapus.
- **Benchmark dataset:** kumpulan soal dan jawaban untuk mengukur regresi/akurasi engine. Bukan data training model.
- **Training:** tidak dilakukan otomatis. Menyimpan log tidak berarti model provider dilatih menggunakan log tersebut.

Log AI nonaktif secara default. Saat diaktifkan, logger hanya menyimpan metadata dan panjang input; teks soal, prompt, payload request, dan pesan error mentah tidak disimpan. Pada pembaruan, log lama dibersihkan dari bidang yang berpotensi memuat teks soal/prompt; log lama yang terlalu besar atau rusak dihapus. Matikan dengan `aisetting logs off` dan hapus dengan `ai logs clear`.

## 10. Offline dan fallback

- Input yang dipahami engine tetap berjalan lokal tanpa API.
- AI dinonaktifkan secara default. Jika AI belum diaktifkan atau API key belum tersedia, Z-CALC mempertahankan jalur lokal dan menampilkan petunjuk pengaturan; tidak ada provider yang dipanggil diam-diam.
- Input ambigu, angka Indonesia seperti `1.000`/`2.500`, slot wajib yang hilang, nilai bertentangan, dan satuan yang tidak cocok ditangani lebih dahulu dengan pertanyaan klarifikasi lokal. Jawaban pengguna tidak digunakan sebagai angka sampai dikirim secara eksplisit.
- Hasil dari jalur fallback AI hanya diterima bila solver lokal menyertakan status verifikasi `VERIFIED` atau `CALCULATION_OK`; hasil tanpa status verifikasi yang diizinkan ditolak.
- Input multi-baris juga mencoba pipeline lokal terlebih dahulu; AI hanya menjadi fallback setelah kegagalan lokal dan opt-in pengguna.
- Jika provider timeout, menolak request, atau gagal, Z-CALC melaporkan kegagalan AI; engine tidak mengarang hasil pengganti.
- Menjalankan AI membutuhkan internet, API key valid, kuota provider, dan model yang mendukung tool calling.

## 11. Troubleshooting

| Gejala | Pemeriksaan |
|---|---|
| API key belum diatur | Jalankan `aisetting key` |
| HTTP 401/403 | Periksa key, izin akun, dan provider |
| HTTP 404 | Periksa endpoint dan model ID |
| Model menolak tool calls | Pilih model yang mendukung tool/function calling |
| Timeout | Naikkan timeout atau periksa koneksi/provider |
| Batas langkah tercapai | Sederhanakan permintaan atau naikkan `max_steps` secara wajar |
| AI tidak dipanggil | Pastikan input gagal dipahami lokal, AI aktif, dan key tersedia |

## 12. Privasi dan keamanan

Jangan menaruh API key di repository. Gunakan penyimpanan key terpisah, batasi permission file, dan aktifkan log hanya bila diperlukan. Endpoint non-lokal wajib HTTPS; HTTP hanya diperbolehkan untuk localhost/loopback. Redirect endpoint ditolak agar header Authorization tidak diteruskan ke tujuan lain. Input yang diteruskan ke provider eksternal akan diproses sesuai kebijakan provider tersebut; jangan kirim informasi rahasia atau data pribadi yang tidak diperlukan.


## Doctor & mode teks (v4.4.2)

- `doctor` (atau `ai doctor`, `doctor offline`) memeriksa lingkungan, API key, endpoint, model, nama tool, koneksi, dan dukungan tool calling.
- Nama tool ke provider memakai `_` (`calculator_solve`); internal tetap `calculator.solve`.
- Jika provider menolak parameter `tools`, AI Brain otomatis memakai mode teks (JSON di dalam balasan) untuk model tersebut. Tool tetap hanya yang terdaftar di Tool Registry.
- **Peran AI = penerjemah.** Prompt melarang AI menghitung/menjelaskan; teks akhirnya dibuang. Output ke pengguna: input terjemahan + hasil/langkah/verifikasi dari engine lokal, atau satu pertanyaan klarifikasi.


## 12. Klarifikasi lokal dan pencatatan kegagalan

Klarifikasi deterministik lokal mendahului fallback AI. Contoh:

- `1.000 + 2` meminta pilihan `ribuan` atau `desimal`; setelah pilihan diterima, input dihitung ulang.
- Soal dengan slot wajib yang belum diisi meminta satu slot pada satu waktu, misalnya massa untuk energi kinetik.
- Nilai bertentangan, satuan yang tidak cocok, atau intent ganda meminta pengguna mengirim ulang soal lengkap yang sudah diperbaiki.
- `batal` membatalkan klarifikasi lokal yang sedang menunggu jawaban. Klarifikasi kedaluwarsa setelah dua menit.

Pencatatan kalimat gagal sepenuhnya opsional dan nonaktif secara default:

```text
failures status
failures on
failures list
failures off
failures clear
```

Saat diaktifkan, maksimal 200 contoh disimpan pada perangkat ini dalam `language/failures.jsonl` dengan permission direktori/file privat. Input dibatasi, pola kredensial dan alamat email disamarkan, dan catatan tidak diunggah atau dikirim ke provider. Gunakan `failures off` untuk menghentikan perekaman dan `failures clear` untuk menghapus catatan. Karena contoh dapat memuat konteks pribadi, aktifkan hanya bila memang diperlukan.
