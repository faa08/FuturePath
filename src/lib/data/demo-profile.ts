import type {
  EvidenceType,
  InsightKind,
  RoadmapHorizon,
  SkillCategory,
  SkillStatus,
} from "@/lib/schemas/ai";

export interface ProfileSummary {
  id: string;
  display_name: string;
  age_band: string;
  education_stage: string;
  discovery_stage: number;
  is_demo: boolean;
}

export interface SkillItem {
  id: string;
  category: SkillCategory;
  skill_name: string;
  status: SkillStatus;
  confidence: number;
  source: "user" | "assessment" | "ai_suggested";
  user_note: string;
}

export interface PotentialInsightItem {
  id: string;
  kind: InsightKind;
  title: string;
  summary: string;
  evidence_explanation: string;
  evidence_type: EvidenceType;
  uncertainty_note: string;
  hitl_status: "pending" | "accepted" | "challenged" | "revised";
  user_challenge_note: string | null;
  ai_revision_note: string | null;
}

export interface CareerExplorationItem {
  id: string;
  title: string;
  overview: string;
  why_match: string;
  relevant_skills: string[];
  skills_to_develop: string[];
  education_paths: string[];
  alternative_paths: string[];
  tradeoffs: { aspect: string; note: string }[];
  real_world_experiment: string;
  match_signal: "exploratory" | "promising" | "strong_signal";
  user_saved: boolean;
}

export interface RoadmapItemRecord {
  id: string;
  horizon: RoadmapHorizon;
  item_type: "goal" | "skill" | "project" | "challenge" | "resource";
  title: string;
  description: string;
  linked_skill: string | null;
  resource_hint: string | null;
  is_completed: boolean;
  proposed_by: "system" | "ai_guide" | "user";
  hitl_approved: boolean;
}

export interface HomeDashboardData {
  profile: ProfileSummary;
  completedAnswersCount: number;
  totalScenarioSteps: number;
  skills: SkillItem[];
  insights: PotentialInsightItem[];
  careers: CareerExplorationItem[];
  roadmap: RoadmapItemRecord[];
}

export const DEMO_COOKIE_NAME = "fp_demo";

export const DEMO_PROFILE: ProfileSummary = {
  id: "demo-nadia",
  display_name: "Nadia",
  age_band: "17-18",
  education_stage: "Siswa SMA Kelas 11",
  discovery_stage: 3,
  is_demo: true,
};

export const DEMO_SKILLS: SkillItem[] = [
  {
    id: "d-skill-1",
    category: "creative",
    skill_name: "Visual storytelling",
    status: "have",
    confidence: 78,
    source: "assessment",
    user_note: "Sering bikin desain poster & feed OSIS.",
  },
  {
    id: "d-skill-2",
    category: "communication",
    skill_name: "Menyusun cerita & copywriting",
    status: "have",
    confidence: 72,
    source: "user",
    user_note: "",
  },
  {
    id: "d-skill-3",
    category: "problem_solving",
    skill_name: "Riset akar masalah",
    status: "developing",
    confidence: 65,
    source: "assessment",
    user_note: "Baru mulai coba wawancara teman sebelum bikin acara.",
  },
  {
    id: "d-skill-4",
    category: "technical",
    skill_name: "Prototyping UI (Figma)",
    status: "developing",
    confidence: 60,
    source: "user",
    user_note: "",
  },
  {
    id: "d-skill-5",
    category: "analytical",
    skill_name: "Analisis data dasar",
    status: "want_to_learn",
    confidence: 40,
    source: "ai_suggested",
    user_note: "",
  },
  {
    id: "d-skill-6",
    category: "leadership",
    skill_name: "Memimpin diskusi tim kecil",
    status: "developing",
    confidence: 58,
    source: "assessment",
    user_note: "",
  },
  {
    id: "d-skill-7",
    category: "technical",
    skill_name: "Dasar HTML/CSS & web",
    status: "want_to_learn",
    confidence: 35,
    source: "user",
    user_note: "",
  },
  {
    id: "d-skill-8",
    category: "practical",
    skill_name: "Manajemen waktu proyek",
    status: "unexplored",
    confidence: 50,
    source: "ai_suggested",
    user_note: "Belum pernah pegang proyek lintas minggu sendirian.",
  },
];

export const DEMO_INSIGHTS: PotentialInsightItem[] = [
  {
    id: "d-ins-1",
    kind: "strength",
    title: "Peka pada alur & pengalaman orang lain",
    summary:
      "Kamu cenderung mencari tahu dulu kenapa orang bingung sebelum langsung membuat solusi visual.",
    evidence_explanation:
      "Berdasarkan pilihanmu di Skenario #1 (tanya 5 teman dulu) dan Skenario #3 (memperbaiki alur pendaftaran daripada menambah promosi).",
    evidence_type: "observed",
    uncertainty_note: "Berdasarkan 2 pilihan skenario—masih perlu diuji di proyek nyata.",
    hitl_status: "pending",
    user_challenge_note: null,
    ai_revision_note: null,
  },
  {
    id: "d-ins-2",
    kind: "hidden_capability",
    title: "Jembatan antara tim visual dan tim teknis",
    summary:
      "Kombinasi minat pada desain visual dan rasa ingin tahu soal logika web membuatmu berpotensi kuat di peran lintas disiplin.",
    evidence_explanation:
      "Kamu menandai 'Prototyping UI' sedang dibangun dan 'Dasar HTML/CSS' ingin dipelajari.",
    evidence_type: "ai_hypothesis",
    uncertainty_note: "Hipotesis awal AI—kamu bebas mengoreksi jika kurang sesuai.",
    hitl_status: "pending",
    user_challenge_note: null,
    ai_revision_note: null,
  },
  {
    id: "d-ins-3",
    kind: "underexplored_interest",
    title: "Pengambilan keputusan berbasis data ringan",
    summary:
      "Belum banyak dieksplorasi, tapi menarik untuk dicoba agar ide kreatifmu didukung bukti angka.",
    evidence_explanation:
      "Dipicu oleh status skill 'Analisis data dasar' yang masih ingin dipelajari dan belum diuji.",
    evidence_type: "self_assessed",
    uncertainty_note: "Belum dieksplorasi bukan berarti kamu tidak mampu.",
    hitl_status: "accepted",
    user_challenge_note: null,
    ai_revision_note: null,
  },
];

export const DEMO_CAREERS: CareerExplorationItem[] = [
  {
    id: "d-car-1",
    title: "Product Designer (UI/UX)",
    overview:
      "Merancang alur dan tampilan aplikasi agar mudah dipakai sekaligus menjawab kebutuhan nyata pengguna.",
    why_match:
      "Cocok dengan pola berpikirmu yang menggabungkan kepekaan visual dengan kebiasaan bertanya sebelum bertindak.",
    relevant_skills: ["Visual storytelling", "Prototyping UI (Figma)", "Riset akar masalah"],
    skills_to_develop: ["Usability testing", "Design system dasar"],
    education_paths: ["Desain Komunikasi Visual", "Sistem Informasi", "Belajar mandiri + portofolio"],
    alternative_paths: ["UX Writer", "Product Manager pemula"],
    tradeoffs: [
      { aspect: "Kritik rutin", note: "Harus siap karyanya dikritik & direvisi berkali-kali." },
      { aspect: "Persaingan awal", note: "Portofolio nyata lebih dinilai daripada sekadar teori." },
    ],
    real_world_experiment:
      "Pilih 1 aplikasi sekolah/harian yang membingungkan, lalu gambar ulang 2 layarnya di Figma dalam 5 hari dan minta pendapat 3 teman.",
    match_signal: "strong_signal",
    user_saved: true,
  },
  {
    id: "d-car-2",
    title: "Frontend Developer (Design-Focused)",
    overview:
      "Membangun antarmuka web interaktif langsung di kode, menjembatani desain dan teknologi.",
    why_match:
      "Ketertarikanmu pada dasar web plus latar visual memberi keunggulan besar di kualitas tampilan produk.",
    relevant_skills: ["Visual thinking", "Dasar HTML/CSS & web"],
    skills_to_develop: ["JavaScript dasar", "Responsive layout", "Debugging sabar"],
    education_paths: ["Informatika / Rekayasa Perangkat Lunak", "Bootcamp / proyek open-source"],
    alternative_paths: ["Creative Technologist", "No-Code Web Builder"],
    tradeoffs: [
      { aspect: "Waktu belajar", note: "Butuh 12–18 bulan konsisten sampai nyaman bikin proyek sendiri." },
      { aspect: "Teknis", note: "Banyak waktu dihabiskan melacak bug kecil." },
    ],
    real_world_experiment:
      "Buat 1 halaman portofolio sederhana pakai HTML/CSS dalam 7 hari tanpa template.",
    match_signal: "promising",
    user_saved: false,
  },
  {
    id: "d-car-3",
    title: "Digital Product Strategist",
    overview:
      "Menentukan fitur apa yang paling penting dibangun berdasarkan riset pengguna dan tujuan tim.",
    why_match:
      "Kebiasaanmu memimpin diskusi kecil dan mencari akar masalah sejalan dengan peran penghubung ini.",
    relevant_skills: ["Riset akar masalah", "Memimpin diskusi tim kecil", "Menyusun cerita"],
    skills_to_develop: ["Analisis data dasar", "Prioritisasi proyek"],
    education_paths: ["Manajemen Bisnis Digital", "Sistem Informasi", "Teknik Industri"],
    alternative_paths: ["Content Strategist", "Community Lead"],
    tradeoffs: [
      { aspect: "Tanggung jawab", note: "Banyak koordinasi lintas orang, minim waktu berkarya sendirian." },
      { aspect: "Pengukuran", note: "Perlu nyaman membaca metrik & hasil eksperimen." },
    ],
    real_world_experiment:
      "Bantu 1 ekskul membuat survei singkat 5 pertanyaan lalu rangkum 3 rekomendasi perbaikan dalam 1 halaman.",
    match_signal: "exploratory",
    user_saved: false,
  },
];

export const DEMO_ROADMAP: RoadmapItemRecord[] = [
  {
    id: "d-rm-1",
    horizon: "short",
    item_type: "challenge",
    title: "Wawancara 3 teman soal aplikasi sekolah",
    description: "Catat 3 momen paling bikin bingung saat mereka memakai aplikasi harian.",
    linked_skill: "Riset akar masalah",
    resource_hint: "Cukup 10 menit ngobrol santai + 3 poin catatan.",
    is_completed: true,
    proposed_by: "system",
    hitl_approved: true,
  },
  {
    id: "d-rm-2",
    horizon: "short",
    item_type: "project",
    title: "Redesain 1 layar pendaftaran acara",
    description: "Ubah alur daftar agar bisa selesai dalam kurang dari 30 detik di HP.",
    linked_skill: "Prototyping UI (Figma)",
    resource_hint: "Gunakan frame mobile 390×844 di Figma.",
    is_completed: false,
    proposed_by: "ai_guide",
    hitl_approved: true,
  },
  {
    id: "d-rm-3",
    horizon: "short",
    item_type: "skill",
    title: "Latihan layout HTML & CSS dasar",
    description: "Bangun 1 kartu profil responsif sederhana untuk merasakan cara kerja web.",
    linked_skill: "Dasar HTML/CSS & web",
    resource_hint: "Cari tutorial flexbox 20 menit lalu langsung praktik.",
    is_completed: false,
    proposed_by: "system",
    hitl_approved: true,
  },
  {
    id: "d-rm-4",
    horizon: "medium",
    item_type: "project",
    title: "Kumpulkan 2 studi kasus mini portofolio",
    description: "Dokumentasikan masalah, proses, hasil desain, dan apa yang kamu pelajari.",
    linked_skill: "Visual storytelling",
    resource_hint: "Simpan rapi di Notion atau 1 halaman web sederhana.",
    is_completed: false,
    proposed_by: "system",
    hitl_approved: true,
  },
  {
    id: "d-rm-5",
    horizon: "medium",
    item_type: "skill",
    title: "Coba baca grafik & metrik sederhana",
    description: "Pelajari cara membedakan opini pribadi vs pola dari hasil survei kecil.",
    linked_skill: "Analisis data dasar",
    resource_hint: "Google Sheets pivot dasar dari survei ekskul.",
    is_completed: false,
    proposed_by: "ai_guide",
    hitl_approved: true,
  },
  {
    id: "d-rm-6",
    horizon: "long",
    item_type: "goal",
    title: "Bandingkan jurusan DKV, SI, & Informatika",
    description: "Pakai What-If Simulator untuk menilai trade-off kurikulum dan gaya belajar masing-masing.",
    linked_skill: null,
    resource_hint: "Ngobrol dengan 1 kakak kelas atau mahasiswa tiap jurusan.",
    is_completed: false,
    proposed_by: "system",
    hitl_approved: true,
  },
];

export function getDemoHomeData(): HomeDashboardData {
  return {
    profile: DEMO_PROFILE,
    completedAnswersCount: 6,
    totalScenarioSteps: 6,
    skills: DEMO_SKILLS,
    insights: DEMO_INSIGHTS,
    careers: DEMO_CAREERS,
    roadmap: DEMO_ROADMAP,
  };
}
