# Playbook: Cara Kerja Penangkal Petir

## 1. Concept & Creative Direction
- **Logline:** Di tengah badai petir yang memuncak, sebuah penampang diorama 3D mengungkap bahwa penangkal petir bukan "penolak" petir—melainkan jalur tembaga berhambatan rendah yang menangkap sambaran dan mengalirkannya aman ke dalam bumi.
- **Creative Differentiation:** Alih-alih animasi diagram 2D datar atau papan teks statis, seluruh proses fisika—pemisahan muatan awan, induksi di ujung runcing, pertemuan *stepped leader* dan *upward streamer*, serta penyaluran arus di luar dinding sementara lampu ruang kerja di dalam rumah tetap menyala tenang—terjadi dalam satu maket arsitektur 3D kontinu dari awan hingga lapisan tanah basah.
- **Narrative / Structural Arc & Lighting Evolution:**
  - *Setup (0–15s):* Sore lembap berubah mendung gelap; pemisahan muatan di awan kumulonimbus.
  - *Escalation (15–29s):* Hujan turun membasahi genteng; induksi muatan positif mengumpul di ujung runcing finial tembaga; jeda hening sesaat saat *stepped leader* turun dan *upward streamer* naik.
  - *Climax (29–53s):* Sambaran *return stroke* menghantam finial, arus plasma melesat turun melalui konduktor tembaga luar (interior rumah cutaway tetap aman), melewati bak kontrol hingga batang arde di bawah tanah.
  - *Resolution (53–68s):* Disipasi radial muatan di lapisan kerikil basah hingga netral; awan terbelah dan cahaya sore keemasan kembali menyinari diorama.
- **Signature Shot:** Shot 5 (`29.5–37.5s`) — *Continuous Vertical Current Tracking*: kilatan *return stroke* membeku sesaat di ujung finial tembaga, lalu kamera crane turun mulus mengikuti denyut arus plasma di sepanjang kabel tembaga luar dinding sementara ruang kerja hangat di balik cutaway tetap tak tersentuh.
- **Selected Native Moves & Transitions:** Weather-State Lighting Morph, 3D-to-2D Projected Callouts, Architectural Cutaway Contrast, Subterranean X-Ray Plinth.
- **Target Scope, Duration & Voice:** Fokus pada 1 bangunan rumah tropis-modern cutaway + 1 sistem penangkal petir konvensional lengkap; durasi ~68 detik; `9:16` (`720x1280` @ `24fps`); narasi Bahasa Indonesia oleh suara dokumenter tenang (`Charon`).

## 2. Asset & Material Breakdown
| Asset | Role | Real Proportions & Sculpted Sub-Parts | Material / Surface Spec | Moving Parts & Pivots |
| :--- | :--- | :--- | :--- | :--- |
| `dioramaWorld` | Env | Plinth `10.4m x 9.2m`, 4 strata tanah turun ke `y = -6.2m`, pohon tinggi `6.8m`, bukit horizon | Rumput `#4B6A37`, humus `#4A3525`, lempung `#8E5D3B`, kerikil `#394854` (`roughness 0.92`) | Kanopi & ranting pohon berayun di pangkal batang |
| `houseCutaway` | Env/Prop | Rumah 2 lantai `6.16m x 6.45m`, atap pelana ke `y = 9.05m`, cutaway sudut depan-kiri | Plester `#DDD3C4` (`rough 0.88`), genteng `#A85338` (`rough 0.72->0.28`), lampu `#FFBE6B` | Cahaya lampu interior konstan + pantulan jendela |
| `lightningSystem` | Hero | Finial `1.85m` (`TIP_Y = 10.90m`), sadel bubungan, konduktor `r=0.022m` di `x=3.18m`, 6 klem, bak kontrol, batang arde `4.8m` di `z=4.25m` | Tembaga sikat `#D67B45` (`metalness 0.88, rough 0.24`), keramik isolator `#ECE6DA` | Denyut selubung plasma arus bergerak sepanjang kurva |
| `stormAndPhysics` | Hero/FX | Awan multi-puff (`y=17..24m`), 420 tetes hujan `InstancedMesh`, 220 partikel muatan, spline petir fraktal | Muatan `-` `#38D9FF`, `+` `#FF784F`, kilat `#FFFFFF`/`#93AEFF` (`AdditiveBlending`) | Pertumbuhan *stepped leader*, *upward streamer*, cincin disipasi tanah |

## 3. Spatial Layout & Clearance Notes
- **Locations / Stages:** `groundY = 0.0`. Rumah di `x ∈ [-3.08, 3.08]`, `z ∈ [-2.6, 2.6]`. Finial di `(0.8, 9.05, 0.0)` hingga `10.90m`. Konduktor turun di `x = 3.18` (clearance `0.10m` dari dinding). Jalur horizontal menuju muka cutaway depan `z = 4.25` di `y = -0.25m`, lalu batang arde vertikal turun hingga `y = -5.05m` sehingga tampak jelas di penampang tanah depan.
- **Camera Safe Corridors:** Kamera bergerak di depan diorama (`z ∈ [9.5, 29.5]`, `x ∈ [-8.5, 10.5]`, `y ∈ [-3.2, 20.5]`). `near = 0.15`, `far = 160`.

## 4. Shot-by-Shot Action Beat Sheet
*(Terkunci ke timestamp eksak `audio/subtitles.vtt`, `DUR = 108.0s`.)*

| Shot | Time (s) | Framing, Lens & Camera Move | Subject Action (Primary) | World Reaction (Secondary) | Ambient Motion | Transition In/Out | Audio / `EV` Cues |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | `0.00–14.10` | Wide 9:16 (`26mm`), crane push-in | Langit mendung, judul muncul, kilat jauh | Pohon miring, tetes hujan awal, lampu ruang kerja menyala | Awan bergulung, rumput berayun | Soft fade-in | `amb_calm_breeze`, `thunder_distant` |
| S2 | `14.10–27.20` | Tilt naik ke awan (`32mm`) | Pemisahan muatan `+` atas & `-` dasar awan | Kilat internal menerangi lekukan awan | Updraft partikel awan | Crane-up kontinu | `amb_storm_build`, `charge_hum`, `thunder_distant` |
| S3 | `27.20–39.50` | Push ke atap & macro finial (`50->85mm`) | Muatan `+` induksi mengumpul di ujung finial | Kilau korona tipis bergetar; genteng basah | Hujan deras miring | Match-tilt turun | `amb_rain_heavy`, `corona_crackle`, `label_ping` |
| S4 | `39.50–51.80` | Low-angle dramatis (`30mm`) | **Hush `42.65–43.30s`:** *stepped leader* turun (`43.4–51.0s`) & *upward streamer* naik (`48.6–51.8s`) | Pantulan biru-koral pada genteng basah | Tetes hujan melambat | Cut tegas low-angle | **Hush**, `stepped_leader`, `upward_streamer` |
| S5 | `51.80–64.30` | **SIGNATURE:** Impact hold (`52.85s`) -> crane turun (`28->36mm`) | *Return stroke* menghantam finial & arus melesat di konduktor luar | Flash terang seluruh diorama, micro-shake, percikan klem | Hujan kecepatan penuh | Vertical crane track | `strike_impact`, `thunder_crack`, `conductor_surge` |
| S6 | `64.30–78.50` | Medium 3/4 (`42mm`) luar vs interior cutaway | Arus plasma turun di kabel luar; lampu & MCB dalam rumah stabil | Kilatan sian di tepi kaca jendela cutaway | Hujan luar kaca | Lateral glide | `conductor_hum`, `interior_safe_contrast` |
| S7 | `78.50–85.80` | Menukik ke permukaan & masuk cutaway tanah (`45mm`) | Arus melewati bak kontrol & menghujam batang arde | Butiran kerikil & lempung berpendar | Hujan mulai mereda | Dive ke bawah grade | `pit_clamp_zap`, `ground_rod_surge`, `label_ping` |
| S8 | `85.80–93.60` | Subterranean wide (`35mm`) 4 strata tanah | Cincin disipasi radial menetralkan muatan hingga padam | Partikel muatan saling melebur & redup | Aliran lembap tanah | Hold & pullback halus | `earth_dissipation`, `sub_settle` |
| S9 | `93.60–108.00` | Pullback lebar 9:16 penuh (`26mm`) | Awan terbelah; sinar sore keemasan; kilas alur 3 tahap | Kilau emas di genteng basah & tembaga | Kabut menguap tenang | Pullback hero | `amb_clearing`, `summary_chime` |

## 5. Sound Design Map
| Cue / Bed | Source | Acoustic Anatomy / Processing | Timing / Trigger | Space & Gain |
| :--- | :--- | :--- | :--- | :--- |
| `amb_calm_breeze` | CC0 wind/trees + `dsp.py` | `hp(80)` + `fade`, J-cut ke badai | `t=0..10s` | Stereo wide, `gain=0.22`, ducked |
| `amb_rain_heavy` | CC0 heavy rain | `hp(100)` + duck `-14dB` saat hush `22.2..22.85s` | `t=10..50s` | Stereo wide, `gain=0.26`, ducked |
| `amb_clearing` | CC0 calm birds/breeze | `lp(6500)` hangat pasca-hujan | `t=50..DUR` | Stereo wide, `gain=0.22`, ducked |
| `thunder_distant` | CC0 distant thunder | `trim_silence()` + `lp(380)` + `room(0.75)` | `EV` S1 & S2 | `pan=-0.25`, `gain=0.55` |
| `stepped_leader` | `dsp.py` | Percikan pulsa bertahap `hp(noise)*env_exp(0.004)` + sweep turun | `EV` tiap step leader | `pan` ikut X, `gain=0.45` |
| `strike_impact` | CC0 lightning crack + `dsp.py` | `trim_silence(CC0)` + `dsp.py` sub-bass `sweep(110->32Hz)` + shockwave | `EV` exact return stroke `t` | Center `pan=0`, `gain=0.90` |
| `conductor_surge` | `dsp.py` | `modal()` resonansi batang tembaga + `swept_bp` arus listrik | `EV` arus konduktor & arde | `pan=+0.35`, `gain=0.55` |
| `earth_dissipation` | `dsp.py` | `lp(brown, 240)` + `swept_bp` menurun radial | `EV` disipasi tanah | Center, `gain=0.50` |

- **Intentional Silences / Breathing Beats:** `0.65s` hujan & angin diturunkan `-14 dB` tepat sebelum *stepped leader* dan *upward streamer* bertemu, menciptakan kontras dramatis sebelum ledakan *return stroke*.
