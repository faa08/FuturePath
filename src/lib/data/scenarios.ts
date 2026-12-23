import type { AdaptiveNextQuestion } from "@/lib/schemas/ai";

export interface ScenarioQuestion extends AdaptiveNextQuestion {
  stepNumber: number;
  isAiFollowup: boolean;
}

export const TOTAL_SCENARIO_STEPS = 6;

/**
 * Core scenarios (steps 1–3) load instantaneously with zero AI latency.
 * Steps 4–6 are generated live by Gemini based on the user's previous answers.
 */
export const CORE_SCENARIOS: ScenarioQuestion[] = [
  {
    stepNumber: 1,
    isAiFollowup: false,
    dimension: "Pemecahan Masalah & Inisiatif",
    scenario_context:
      "Acara tahunan ekskulmu tinggal 2 minggu lagi, tapi jumlah pendaftar masih jauh di bawah target.",
    question_prompt: "Langkah pertama apa yang paling mungkin langsung kamu ambil?",
    adaptation_reason: "Skenario pembuka untuk melihat kecenderungan awalmu saat menghadapi masalah nyata.",
    options: [
      {
        id: "s1_research",
        label: "Ngobrol dengan 5 teman yang belum daftar buat tahu alasannya",
        signal_hint: "Riset & mencari akar masalah",
      },
      {
        id: "s1_design",
        label: "Bikin ulang poster & alur pendaftaran supaya jauh lebih jelas",
        signal_hint: "Visual & eksekusi cepat",
      },
      {
        id: "s1_rally",
        label: "Ajak ketua kelas & teman dekat bantu sebar informasi bareng",
        signal_hint: "Koordinasi & komunikasi",
      },
      {
        id: "s1_data",
        label: "Cek data pendaftar tahun lalu buat cari pola jam dan saluran terbaik",
        signal_hint: "Analisis pola & data",
      },
    ],
  },
  {
    stepNumber: 2,
    isAiFollowup: false,
    dimension: "Gaya Kerja & Peran Tim",
    scenario_context:
      "Kamu masuk kelompok tugas proyek 4 orang yang belum pernah kerja bareng. Hari pertama terasa bingung harus mulai dari mana.",
    question_prompt: "Peran mana yang paling natural kamu ambil tanpa disuruh?",
    adaptation_reason: "Memetakan cara kamu berkolaborasi dan membagi energi di dalam tim.",
    options: [
      {
        id: "s2_structure",
        label: "Memecah tugas jadi checklist kecil dan membagi tenggat waktu",
        signal_hint: "Struktur & kepemimpinan",
      },
      {
        id: "s2_explore",
        label: "Mengumpulkan ide liar dulu lalu mencari konsep paling unik",
        signal_hint: "Kreativitas & eksplorasi",
      },
      {
        id: "s2_build",
        label: "Langsung bikin kerangka/contoh nyata biar tim punya gambaran",
        signal_hint: "Praktis & prototyping",
      },
      {
        id: "s2_mediate",
        label: "Mendengarkan pendapat tiap orang lalu menyatukannya jadi satu arah",
        signal_hint: "Empati & fasilitasi",
      },
    ],
  },
  {
    stepNumber: 3,
    isAiFollowup: false,
    dimension: "Motivasi & Eksplorasi Bebas",
    scenario_context:
      "Kamu dapat 1 akhir pekan kosong tanpa tugas, tanpa ujian, dan bebas memakai laptop atau peralatan apa pun.",
    question_prompt: "Aktivitas mana yang paling bikin kamu lupa waktu?",
    adaptation_reason: "Menggali rasa ingin tahu murni di luar tekanan nilai sekolah.",
    options: [
      {
        id: "s3_code",
        label: "Ngoprek cara bikin alat mini, bot, atau web sederhana yang berguna",
        signal_hint: "Teknis & membangun sistem",
      },
      {
        id: "s3_craft",
        label: "Mengedit video, mendesain tampilan, atau bikin karya visual/audio",
        signal_hint: "Kreatif & storytelling",
      },
      {
        id: "s3_sell",
        label: "Mencoba ide jualan kecil atau bikin konten yang bisa menjangkau banyak orang",
        signal_hint: "Inisiatif bisnis & dampak",
      },
      {
        id: "s3_dive",
        label: "Membongkar satu topik yang bikin penasaran sampai benar-benar paham",
        signal_hint: "Riset mendalam & rasa ingin tahu",
      },
    ],
  },
];

/**
 * Backup adaptive scenarios used ONLY if all Gemini models fail transiently.
 */
export const FALLBACK_FOLLOWUPS: Record<number, AdaptiveNextQuestion> = {
  4: {
    dimension: "Preferensi Dampak & Nilai",
    scenario_context:
      "Bayangkan kamu berhasil membuat sebuah karya yang dipakai oleh 100 orang di sekitarmu.",
    question_prompt: "Pujian mana yang paling terasa berarti buatmu?",
    adaptation_reason: "Pertanyaan cadangan untuk menggali jenis dampak yang paling memotivasimu.",
    options: [
      {
        id: "s4_useful",
        label: "\"Ini beneran menghemat waktuku setiap hari!\"",
        signal_hint: "Dampak fungsional & praktis",
      },
      {
        id: "s4_beauty",
        label: "\"Karya kamu beda banget dan enak dilihat.\"",
        signal_hint: "Estetika & orisinalitas",
      },
      {
        id: "s4_clear",
        label: "\"Akhirnya aku paham topik rumit ini gara-gara penjelasanmu.\"",
        signal_hint: "Komunikasi & edukasi",
      },
      {
        id: "s4_trust",
        label: "\"Tim kita jadi jauh lebih kompak pas kamu yang pegang.\"",
        signal_hint: "Kepemimpinan & kepercayaan",
      },
    ],
  },
  5: {
    dimension: "Respon terhadap Hambatan",
    scenario_context:
      "Proyek yang sudah kamu kerjakan seminggu ternyata kurang cocok saat diuji ke teman-teman.",
    question_prompt: "Reaksi jujur apa yang biasanya muncul lebih dulu?",
    adaptation_reason: "Memahami bagaimana kamu menghadapi ketidakpastian dan proses revisi.",
    options: [
      {
        id: "s5_debug",
        label: "Mencari bagian spesifik mana yang bikin gagal lalu memperbaikinya satu-satu",
        signal_hint: "Iterasi analitis",
      },
      {
        id: "s5_pivot",
        label: "Berani membuang ide lama dan coba pendekatan yang sama sekali baru",
        signal_hint: "Adaptabilitas & eksperimen",
      },
      {
        id: "s5_feedback",
        label: "Minta pendapat jujur dari beberapa orang sebelum memutuskan revisi",
        signal_hint: "Kolaborasi & validasi",
      },
      {
        id: "s5_pause",
        label: "Mundur sebentar biar tenang, lalu evaluasi apakah tujuannya masih tepat",
        signal_hint: "Reflektif & strategis",
      },
    ],
  },
  6: {
    dimension: "Lingkungan Belajar Ideal",
    scenario_context:
      "Saat harus mempelajari skill baru yang sama sekali belum pernah kamu sentuh sebelumnya.",
    question_prompt: "Cara belajar mana yang paling bikin kamu bertahan sampai bisa?",
    adaptation_reason: "Membantu menyusun roadmap yang realistis sesuai ritme belajarmu.",
    options: [
      {
        id: "s6_project",
        label: "Langsung bikin proyek mini sambil googling saat mentok",
        signal_hint: "Belajar lewat praktik",
      },
      {
        id: "s6_guided",
        label: "Ikuti panduan langkah demi langkah yang rapi dari dasar",
        signal_hint: "Struktur & fondasi",
      },
      {
        id: "s6_peer",
        label: "Belajar bareng teman atau diskusi di komunitas yang minatnya sama",
        signal_hint: "Belajar sosial & kolaboratif",
      },
      {
        id: "s6_challenge",
        label: "Ikut tantangan/lomba kecil yang punya tenggat waktu jelas",
        signal_hint: "Terpacu target & eksperimen",
      },
    ],
  },
};
