# Modul Fisika dan Elektronika — Referensi historis dan pengembangan 7.1

Modul ini menambah perhitungan rumus teknik ke kalkulator matematika. Input dihitung secara lokal, hasil disertai formula, substitusi, langkah, satuan SI, dan pemeriksaan numerik independen.

## Fisika

| Perintah/contoh | Rumus | Hasil |
|---|---|---|
| `fisika kecepatan jarak=100 m waktu=5 s` | `v = s/t` | `20 m/s` |
| `fisika jarak kecepatan=4 m/s waktu=3 s` | `s = v·t` | `12 m` |
| `fisika waktu jarak=100 m kecepatan=20 m/s` | `t = s/v` | `5 s` |
| `fisika gaya massa=10 kg percepatan=2 m/s2` | `F = m·a` | `20 N` |
| `fisika energi kinetik massa=2 kg kecepatan=3 m/s` | `Ek = ½mv²` | `9 J` |
| `fisika energi potensial massa=2 kg tinggi=10 m` | `Ep = mgh` | memakai `g=9,80665 m/s²` bila tidak diberikan |
| `fisika momentum massa=2 kg kecepatan=3 m/s` | `p = m·v` | `6 kg·m/s` |
| `fisika tekanan gaya=100 N luas=2 m2` | `p = F/A` | `50 Pa` |
| `Calculate acceleration from a velocity change of 20 m/s over 4 seconds` | `a = Δv/t` | `5 m/s²` |
| `Calculate kinetic energy mass=2 lb speed=10 mph` | `Ek = ½mv²` | sekitar `9,0648 J` |
| `Find the heat needed to raise 2 kg by 10 K at 4200 J/(kg·K)` | `Q = mcΔT` | `84.000 J` |
| `Calculate hydrostatic pressure density=1000 kg/m3 depth=2 m` | `p = ρgh` | `19.613,3 Pa` |
| `Calculate buoyant force fluid density=1000 kg/m3 volume=0.01 m3` | `Fb = ρgV` | `98,0665 N` |
| `Calculate wave speed frequency=50 Hz wavelength=2 m` | `v = fλ` | `100 m/s` |
| `Calculate final velocity initial velocity=5 m/s acceleration=2 m/s2 time=3 s` | `v = u + at` | `11 m/s` |
| `Calculate impulse force=10 N time interval=2 s` | `J = FΔt` | `20 N·s` |
| `Calculate wavelength speed=100 m/s frequency=50 Hz` | `λ = v/f` | `2 m` |

Perhitungan lain yang tersedia: berat, usaha (opsional sudut), daya mekanik, massa jenis, kalor, frekuensi dari periode, gaya sentripetal, dan hukum Hooke. Hukum Hooke menampilkan besar gaya pemulih `|F| = k|x|` serta mencatat bahwa arahnya berlawanan dengan simpangan.

## Elektronika

| Perintah/contoh | Rumus | Hasil |
|---|---|---|
| `elektronika hukum ohm tegangan=12 V hambatan=4 ohm` | `I = V/R` | `3 A` |
| `elektronika daya listrik tegangan=12 V arus=2 A` | `P = V·I` | `24 W` |
| `elektronika resistor seri 100 ohm 220 ohm` | `Rt = R1 + R2` | `320 Ω` |
| `1ohm+1ohm` atau `1Ω+1Ω` | `Rt = R1 + R2` | `2 Ω` |
| `1 ohm + 2kΩ` | `Rt = R1 + R2` | `2001 Ω` |
| `elektronika resistor paralel 100 ohm 100 ohm` | `1/Rt = 1/R1 + 1/R2` | `50 Ω` |
| `elektronika pembagi tegangan tegangan masuk=12 V resistor atas=1000 ohm resistor bawah=2000 ohm` | `Vout = Vin·R2/(R1+R2)` | `8 V` |
| `elektronika muatan arus=2 A waktu=5 s` | `Q = I·t` | `10 C` |
| `elektronika energi kapasitor kapasitansi=100 uF tegangan=10 V` | `E = ½CV²` | `0,005 J` |
| `elektronika konstanta waktu RC hambatan=1000 ohm kapasitansi=100 uF` | `τ = R·C` | `0,1 s` |
| `Calculate inductive reactance inductance=10 mH frequency=60 Hz` | `XL = 2πfL` | `3,7699 Ω` |
| `Calculate capacitive reactance capacitance=100 uF frequency=50 Hz` | `XC = 1/(2πfC)` | `31,831 Ω` |
| `Calculate resonant frequency inductance=10 mH capacitance=100 uF` | `f0 = 1/(2π√LC)` | `159,155 Hz` |
| `Calculate RLC impedance resistance=10 ohms inductance=10 mH capacitance=100 uF frequency=50 Hz` | `Z = √(R²+(XL−XC)²)` | `30,3823 Ω` |
| `Calculate capacitors in series C1=100 uF C2=100 uF` | `1/Ct = 1/C1 + 1/C2` | `50 µF` |
| `Calculate capacitors in parallel C1=100 uF C2=220 uF` | `Ct = C1 + C2` | `320 µF` |

Hukum Ohm dapat menghitung salah satu dari tegangan, arus, atau hambatan jika dua lainnya diberikan. Daya dapat dihitung dari `V` dan `I`, `I` dan `R`, atau `V` dan `R`. Juga tersedia perhitungan resistor seri LED: `elektronika resistor led tegangan=5 V vf=2 V arus=0,02 A`. Tegangan sumber harus lebih besar dari tegangan maju LED; kondisi sama besar tidak menghasilkan resistor 0 Ω yang valid.

## Penulisan satuan

Nilai dikonversi ke satuan SI untuk perhitungan. Satuan yang umum dikenali meliputi satuan SI seperti `kg`, `g`, `mg`, `µg`, `m`, `km`, `cm`, `mm`, `s`, `ms`, `µs`, `menit`, `jam`, `m/s`, `m/s²`, `km/h`, `V`, `mV`, `A`, `mA`, `ohm`, `kΩ`, `F`, `uF`, `nF`, `pF`, `J`, `kJ`, `W`, `N`, `Pa`, dan `Hz`; serta beberapa satuan umum berbahasa Inggris seperti `lb`, `oz`, `mile`, `ft`, `in`, `mph`, `lbf`, `dyn`, `ft²`, `ft³`, `cal`, `kcal`, `Wh`, `kWh`, `°F`, dan `°C` pada besaran yang sesuai. Kapasitas kalor spesifik mendukung bentuk seperti `J/(kg*K)` dan `kJ/(kg*K)`. Notasi resistor juga menerima `Ω`, `Ω`, `ohm`, dan prefiks seperti `mΩ`, `kΩ`, serta `MΩ`. Desimal dapat ditulis dengan koma pada format Indonesia, misalnya `1,5`. Dalam input terminal format Indonesia, titik yang diikuti tiga digit dibaca sebagai ribuan (`1.234` = 1234); format campuran `1.234,56` juga diterima. Di argumen fungsi seperti `round(2.567,2)`, titik tetap desimal dan koma menjadi pemisah argumen.

Prefiks SI peka huruf besar-kecil: `mV` berbeda dari `MV`, `mA` berbeda dari `MA`, `mΩ` berbeda dari `MΩ`, dan `mHz` berbeda dari `MHz`. Satuan yang tidak dikenal atau tidak cocok dengan dimensi parameter akan ditolak, bukan diabaikan.

Untuk label bernama, bentuk `nama=angka satuan` direkomendasikan. Simbol satu huruf harus menggunakan `=`, misalnya `v=12` atau `r=4`, untuk menghindari benturan dengan kata dalam kalimat.

## Cakupan yang diperluas pada V5.1

- Fisika: tekanan hidrostatis, gaya apung, kecepatan gelombang, panjang gelombang, kecepatan akhir, perpindahan dengan percepatan konstan, dan impuls. Massa jenis mendukung `kg/m³`, `g/cm³`, dan `kg/L`.
- Elektronika AC: reaktansi induktif/kapasitif, frekuensi resonansi LC ideal, dan magnitudo impedansi seri RLC. Induktansi menerima `H`, `mH`, `µH/uH`, dan `nH`; frekuensi menerima `Hz`, `kHz`, `MHz`, dan `GHz`.
- Kapasitor: kombinasi dua kapasitor seri atau paralel. Frekuensi dari periode kini memakai field `period` dengan benar.
- Input bahasa Inggris mengarahkan istilah elektronik AC ke modul elektronika agar tidak salah diklasifikasikan sebagai frekuensi fisika.

## Batas model

- Fisika memakai rumus ideal yang tercantum, bukan pemodelan numerik semua fenomena.
- Elektronika menghitung rumus komponen/rangkaian ideal, bukan simulasi SPICE, analisis transient rangkaian umum, toleransi komponen, suhu, ESR, parasitik, atau efek nonlinier.
- Input dengan satuan yang tidak dikenali tidak boleh dianggap telah dikonversi; masukkan nilai dalam satuan SI yang sesuai.
- Hasil teknik tetap memerlukan pemeriksaan konteks, batas komponen, dan kondisi nyata sebelum dipakai di luar pembelajaran.

## Tambahan pada branch pengembangan `v7.1-dev` (belum dirilis)

Bagian berikut mendokumentasikan tambahan yang sedang diuji pada branch pengembangan. Bagian ini bukan pernyataan bahwa fitur tersebut sudah masuk ke paket stabil 7.0.0.

### Gerak proyektil ideal

```text
fisika gerak proyektil kecepatan awal=20 m/s sudut=30 derajat
```

Solver menampilkan jangkauan horizontal, waktu terbang, dan tinggi maksimum. Model mengabaikan hambatan udara dan mengasumsikan ketinggian awal sama dengan ketinggian akhir. Gravitasi default `9.80665 m/s²` hanya digunakan bila tidak diberikan. Sudut peluncuran harus berada pada 0–90 derajat.

### Pemeriksaan KCL dan KVL

```text
elektronika KCL arus masuk=2 A arus keluar=2 A
elektronika KVL tegangan sumber=12 V total jatuh tegangan=12 V
```

Kedua mode membandingkan jumlah total yang diberikan dan melaporkan residual serta status `BALANCED` atau `NOT BALANCED`. Ini belum merupakan solver jaringan multi-cabang atau solver rangkaian umum.

### Impedansi seri RLC

Output tambahan mencakup bentuk kompleks `Z = R + j(XL − XC)`, magnitudo, dan sudut fase. Hasil utama tetap magnitudo impedansi.

Lihat [`Z-CALC-7.1-SCIENCE-NLP.md`](Z-CALC-7.1-SCIENCE-NLP.md) untuk cakupan dan batasan rinci.
