<div align="center">

# FUTUREPATH

**Kenali Potensimu. Rancang Masa Depanmu.**

Platform eksplorasi potensi diri, pemetaan skill, dan perencanaan arah masa depan berbasis AI untuk remaja usia 15–19 tahun — dirancang dengan pendekatan *Human-in-the-Loop*, transparan, dan bebas label permanen.

[![Live Demo](https://img.shields.io/badge/Live_Demo-futurepath--id.vercel.app-123C35?style=for-the-badge)](https://futurepath-id.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-0B2622?style=for-the-badge&logo=nextdotjs)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_+_RLS-123C35?style=for-the-badge&logo=supabase)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-0B2622?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)

**[Buka Aplikasi Live](https://futurepath-id.vercel.app)** · **[Coba Mode Demo (1 Klik)](https://futurepath-id.vercel.app/demo)**

</div>

---

## Mengapa FUTUREPATH?

Banyak remaja usia 15–19 tahun bingung bukan karena tidak punya potensi, tetapi karena belum memiliki ruang yang aman untuk mengenali pola diri mereka sendiri. Tes konvensional sering kali terasa kaku, menghakimi lewat skor, atau memaksa remaja memilih satu profesi sejak dini.

**FUTUREPATH** membangun alur eksplorasi yang ikut tumbuh bersama penggunanya:
- **Bukan tes psikologi atau diagnosis permanen** — semua hasil bersifat eksploratif dan boleh berubah seiring waktu.
- **Berbasis bukti transparan** — setiap insight membedakan `Bukti observasi`, `Penilaian diri`, dan `Hipotesis AI`.
- **AI memberi saran, manusia memegang kendali (*Human-in-the-Loop*)** — pengguna bisa menyetujui, menantang, dan merevisi hasil analisis AI secara langsung.

---

## Fitur Utama

| Tahap | Fitur | Deskripsi |
|---|---|---|
| **01** | **Kenali Diri (`/discover`)** | 6 skenario berbasis situasi nyata yang adaptif — pertanyaan lanjutan menyesuaikan pilihan & alasan pengguna, lengkap dengan countdown fokus `3-2-1` dan ringkasan *Pola Awalmu*. |
| **02** | **Peta Skill & Insight (`/skills`)** | Tumpukan kartu **Insight** yang bisa digeser (lengkap dengan fitur **Tantang AI** untuk koreksi langsung) + visualisasi **Radar Chart** dengan 4 status jujur: *Sudah bisa*, *Sedang dibangun*, *Ingin dipelajari*, dan *Belum dicoba*. |
| **03** | **What-If Simulator (`/explore`)** | Perbandingan objektif dua jalur sekaligus — estimasi waktu belajar awal, skill inti yang dibutuhkan (dianalisis mandiri oleh AI per jalur), peluang, tantangan, dan eksperimen 7 hari. |
| **03b** | **Arah Karier (`/explore`)** | Rekomendasi beberapa arah karier yang berbeda lengkap dengan *trade-offs* jujur, jalur pendidikan/alternatif, fitur bookmark, dan tombol pintas ke **What-If**. |
| **04** | **Roadmap Adaptif (`/roadmap`)** | Target pengembangan terbagi dalam jangka *Pendek* (`1–4 mgg`), *Menengah* (`2–6 bln`), dan *Panjang* (`6–18 bln`) — progres tersimpan dan pembaruan AI menjaga target yang sudah selesai. |
| **05** | **Playground (`AI Personal Guide`)** | Ruang diskusi kontekstual yang memahami perjalanan pengguna tanpa identitas pribadi. Saat AI mengusulkan perubahan skill/roadmap, sistem **selalu meminta persetujuan pengguna** terlebih dahulu. |
| **+** | **Mode Demo 1 Klik (`/demo`)** | Profil contoh **Desia** yang sudah terisi penuh agar juri dan pengunjung dapat mencoba seluruh alur tanpa registrasi. |

### Dua Titik *Human-in-the-Loop* (HITL)
1. **HITL #1 — Tantang & Revisi Insight (`/skills`):** Pengguna tidak dipaksa menerima hipotesis AI. Pengguna dapat menekan **Tantang AI**, menulis koreksi pribadi, dan AI langsung memperbarui insight beserta catatan refleksinya.
2. **HITL #2 — Gerbang Persetujuan Aksi (`Playground`):** Ketika AI mengusulkan penambahan target roadmap atau pembaruan status skill, perubahan **tidak pernah dieksekusi otomatis** — pengguna harus memilih **Setujui & Terapkan** atau **Abaikan**.

---

## Arsitektur Sistem & Ketahanan AI

```mermaid
flowchart LR
    U["Remaja / Juri<br/>(Mobile & Desktop)"] --> N["Next.js 16 App Router<br/>(Turbopack + Cache Components)"]
    N --> A["Server API Routes<br/>(/api/ai/*, /api/skills, /api/roadmap)"]
    A --> S["Supabase Postgres<br/>(Auth + Strict RLS)"]
    A --> Z["Safety Sanitizer +<br/>Zod Schema Validation"]
    Z --> CB["AI Gateway<br/>(Circuit Breaker & Failover)"]
    CB --> P1["Provider Utama<br/>(Groq API)"]
    CB --> P2["Provider Cadangan<br/>(Google GenAI API)"]
```

- **Multi-Provider Automatic Failover:** jika model utama mengalami `503`, `429`, `404`, atau timeout, *circuit breaker* in-memory otomatis mengalihkan permintaan ke model/provider cadangan tanpa mengubah kontrak output JSON.
- **Strict Structured Output (`Zod v4`):** setiap respons AI divalidasi dengan skema ketat sebelum dikirim ke antarmuka atau disimpan ke database.
- **Privacy Guard (`sanitizeUserText`):** menghapus accidental PII (email/nomor telepon) dari teks bebas sebelum dikirim ke layanan AI.
- **Row Level Security (RLS):** seluruh 9 tabel database dilindungi kebijakan RLS berbasis `auth.uid()` dan akses tabel langsung dari peran `anon` ditutup.

---

## Tech Stack

- **Framework:** [Next.js 16.5.3](https://nextjs.org) (App Router, Turbopack, Cache Components, Partial Prefetching)
- **UI & Styling:** [React 19.3.1](https://react.dev), [TypeScript 5](https://www.typescriptlang.org), [Tailwind CSS 4.3.3](https://tailwindcss.com)
- **Visualisasi & Ikon:** [Recharts 3.11.3](https://recharts.org) (Radar Chart Peta Skill), [Lucide React](https://lucide.dev)
- **Typography:** `Plus Jakarta Sans` (wordmark `FUTUREPATH` / `PLAYGROUND`) & `Outfit` (heading & body)
- **Backend & Database:** [Supabase](https://supabase.com) (`@supabase/supabase-js`, `@supabase/ssr`) — PostgreSQL dengan 9 tabel terproteksi RLS & autentikasi minimal
- **AI & Validasi:** Groq API + [`@google/genai`](https://www.npmjs.com/package/@google/genai) (server-side only), [`zod` 4.6.7](https://zod.dev)
- **Deployment:** [Vercel](https://vercel.com)

---

## Identitas Visual

| Token | Hex | Peran |
|---|---|---|
| **Deep Emerald** | `#123C35` | Warna utama, tombol primer, *FuturePass*, bottom dock mobile |
| **Ivory** | `#F5F1E8` | Latar belakang utama yang hangat dan tenang |
| **Champagne Gold** | `#C6A15B` | Aksen highlight, garis bukti, tombol CTA hero |
| **Sky Blue** | `#77C9E8` | Data visualisasi (Radar Chart & bar perbandingan) |
| **Pure White** | `#FFFFFF` | Permukaan kartu bersih tanpa border kasar |

---

## Struktur Proyek

```text
├── public/                     # Artwork hero mobile (9:16) & desktop (16:9)
├── supabase/
│   └── schema.sql              # Skema 9 tabel, enums, triggers, RLS, dan explicit GRANT
└── src/
    ├── app/
    │   ├── page.tsx            # Landing Page (Hero + Alur + Kendali Penuh + Pratinjau Cepat)
    │   ├── auth/               # Login / Register minimal + Demo Mode
    │   ├── demo/               # Entry point 1-klik Mode Demo (Desia)
    │   ├── home/               # Beranda + FuturePass expedition ticket
    │   ├── discover/           # 6 skenario adaptif + analisis Pola Awalmu
    │   ├── skills/             # Swipeable Insight Deck (HITL #1) & Peta Skill (Radar)
    │   ├── explore/            # What-If Simulator & Arah Karier
    │   ├── roadmap/            # Roadmap adaptif (Pendek / Menengah / Panjang)
    │   └── api/                # Health check, Auth/Demo, CRUD, dan seluruh endpoint AI
    ├── components/             # Komponen UI responsif (mobile-first + desktop split layout)
    └── lib/
        ├── ai/                 # AI Gateway (failover + circuit breaker) & safety prompt
        ├── data/               # Session loader, skenario inti, dan data demo Desia
        ├── schemas/            # Skema Zod terpusat untuk semua respons AI
        └── supabase/           # Konfigurasi Supabase client & server (async cookies)
```

---

## Skema Database (`supabase/schema.sql`)

9 tabel utama yang saling terhubung dengan `auth.users`:
1. `profiles` — profil minimal (`display_name`, `age_band`, `education_stage`, `discovery_stage`)
2. `assessment_sessions` — sesi eksplorasi **Kenali Diri**
3. `assessment_answers` — riwayat jawaban & refleksi tiap skenario
4. `user_skills` — skill terpetakan (`have`, `developing`, `want_to_learn`, `unexplored`)
5. `potential_insights` — insight AI + status & catatan revisi *Human-in-the-Loop*
6. `career_explorations` — opsi arah karier, *trade-offs*, dan status bookmark
7. `future_simulations` — riwayat perbandingan **What-If Simulator**
8. `roadmap_items` — target pengembangan multi-horizon
9. `guide_messages` — riwayat obrolan & usulan aksi **Playground**

---

## Menjalankan Secara Lokal

### 1. Clone & Install
```bash
git clone https://github.com/faa08/FuturePath.git
cd FuturePath
npm install
```

### 2. Siapkan Environment Variables
Salin `.env.example` menjadi `.env.local`, lalu isi nilainya:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Provider AI utama & cadangan (server-side only)
GROQ_API_KEY=your-groq-api-key
GROQ_MODEL=qwen/qwen3.8-27b
GEMINI_API_KEY=your-google-genai-api-key
GEMINI_MODEL=gemini-3.5-flash-lite

DEMO_MODE_ENABLED=true
```

> **Catatan keamanan:** jangan pernah mem-commit `.env.local` ke Git. Seluruh pemanggilan API AI hanya berjalan di server (`Route Handlers`).

### 3. Setup Supabase
1. Buat project baru di Supabase, lalu jalankan isi [`supabase/schema.sql`](supabase/schema.sql) di **SQL Editor**.
2. Pada **Authentication → Sign In / Providers → Email**, pastikan:
   - `Enable email provider` = **ON**
   - `Confirm email` = **OFF** *(untuk alur registrasi langsung tanpa verifikasi email)*

### 4. Jalankan Development Server
```bash
npm run dev
```
Buka `http://localhost:3000` dan cek status integrasi di `http://localhost:3000/api/health`.

### 5. Build Production
```bash
npm run build
npm run start
```

---

## Keamanan, Etika & Deklarasi AI

- **Minimasi data pribadi:** pendaftaran hanya meminta nama panggilan, email, dan password — tanpa nomor HP, NISN, alamat, atau upload dokumen sensitif.
- **Anti-stigma:** sistem menghindari klaim IQ, diagnosis psikologis, maupun label kepribadian permanen.
- **Transparansi penggunaan AI:** AI digunakan pada alur pembuatan skenario adaptif, analisis pola awal, revisi insight berbasis koreksi pengguna, simulasi *What-If*, eksplorasi arah karier, penyusunan roadmap, dan *Playground*. Seluruh keluaran AI bersifat saran eksploratif dengan kendali akhir tetap pada pengguna.

---

## Tim Pengembang

Project by:
1. **Muhammad Fachry Al-Insani**
2. **Desia Anjani**

---

<div align="center">

Dibangun untuk membantu remaja Indonesia mengenali arah masa depan dengan lebih jujur, tenang, dan terukur.

</div>
