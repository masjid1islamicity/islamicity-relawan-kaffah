import { Campaign, ImpactMilestone, SdgGoalDefinition, VolunteerProfile } from '../types';

export const SDG_GOALS_DATA: SdgGoalDefinition[] = [
  {
    goalNumber: 1,
    code: 'SDG 1',
    title: 'Tanpa Kemiskinan',
    englishTitle: 'No Poverty',
    accentHex: '#E5243B',
    maqashidPillar: 'Hifzhul Mal (Menjaga & Memberdayakan Harta)',
    dalilShort: 'QS. Al-Hasyr: 7 — Agar harta tidak hanya beredar di antara orang-orang kaya saja.',
    empowermentFocus: 'Transformasi mustahik rentan menjadi pelaku usaha mikro mandiri berbasis zakat produktif.',
    linkedCampaignIds: ['camp-5', 'camp-1'],
    target2026Label: '80 Keluarga Mustahik Naik Kelas Menjadi Muzaki & 5.000 Jiwa Terlindungi',
    unitImpactLabel: 'paket dukungan modal keluarga prasejahtera',
    rupiahPerUnitImpact: 250000,
    smartRecommendation:
      'Prioritaskan zakat produktif pendampingan 6 bulan pada asnaf miskin produktif agar rasio graduasi kemiskinan meningkat >80%.',
  },
  {
    goalNumber: 2,
    code: 'SDG 2',
    title: 'Tanpa Kelaparan',
    englishTitle: 'Zero Hunger',
    accentHex: '#DDA63A',
    maqashidPillar: 'Hifzhun Nafs (Menjaga Jiwa)',
    dalilShort: "HR. Bukhari & Muslim — Sebaik-baik amalan adalah memberi makan (Ith'amut Tha'am).",
    empowermentFocus: 'Ketahanan pangan berkelanjutan melalui Dapur Ummat Tanggap Bencana & Jum’at Barokah rutin.',
    linkedCampaignIds: ['camp-6', 'camp-1'],
    target2026Label: '9.000+ Porsi Makanan Sehat & Paket Sembako Keluarga Dhuafa',
    unitImpactLabel: 'porsi makan siang bergizi halal',
    rupiahPerUnitImpact: 25000,
    smartRecommendation:
      'Optimalkan pengadaan bahan baku dari petani & UMKM binaan sekitar posko Jum’at Barokah untuk dampak ekonomi ganda.',
  },
  {
    goalNumber: 3,
    code: 'SDG 3',
    title: 'Kehidupan Sehat & Sejahtera',
    englishTitle: 'Good Health & Well-Being',
    accentHex: '#4C9F38',
    maqashidPillar: 'Hifzhun Nafs (Menjaga Jiwa)',
    dalilShort: 'QS. Al-Ma’idah: 32 — Barangsiapa memelihara kehidupan seorang manusia, seakan memelihara seluruh manusia.',
    empowermentFocus: 'Akses ambulans gratis, klinik berjalan lansia, dan pemeriksaan kesehatan warga pelosok.',
    linkedCampaignIds: ['camp-4'],
    target2026Label: '2.200 Pemeriksaan Medis Gratis & Layanan Rujukan Ambulans 24 Jam',
    unitImpactLabel: 'layanan pemeriksaan medis & obat lansia',
    rupiahPerUnitImpact: 60000,
    smartRecommendation:
      'Perluas jadwal klinik keliling pada pekan Ayyamul Bidh di dusun pesisir Cidaun yang minim fasilitas puskesmas.',
  },
  {
    goalNumber: 4,
    code: 'SDG 4',
    title: 'Pendidikan Berkualitas',
    englishTitle: 'Quality Education',
    accentHex: '#C5192D',
    maqashidPillar: "Hifzhul 'Aql (Menjaga Akal)",
    dalilShort: 'HR. Muslim — Ilmu yang bermanfaat termasuk shadaqah jariyah yang pahalanya terus mengalir.',
    empowermentFocus: 'Beasiswa penuh santri yatim penghafal Al-Qur’an & peningkatan kompetensi relawan terlatih.',
    linkedCampaignIds: ['camp-2'],
    target2026Label: '120 Santri Yatim Lulus Hafalan Mutqin & 1.000+ Jam Modul Pelatihan Relawan',
    unitImpactLabel: 'hari beasiswa penuh & kitab santri yatim',
    rupiahPerUnitImpact: 75000,
    smartRecommendation:
      'Integrasikan literasi keuangan syariah dasar dan keterampilan digital bagi santri senior pesantren binaan.',
  },
  {
    goalNumber: 6,
    code: 'SDG 6',
    title: 'Air Bersih & Sanitasi Layak',
    englishTitle: 'Clean Water & Sanitation',
    accentHex: '#26BDE2',
    maqashidPillar: 'Hifzhun Nasl (Menjaga Keturunan & Lingkungan)',
    dalilShort: "HR. Ahmad — Sedekah terbaik adalah memberi air minum (Saqyal Maa').",
    empowermentFocus: 'Wakaf sumur bor dalam 90m bertenaga surya & pipanisasi gravitasi bebas krisis air.',
    linkedCampaignIds: ['camp-3'],
    target2026Label: '1.500 Jiwa / 320 KK Menikmati Air Bersih Layak Minum Sepanjang Tahun',
    unitImpactLabel: 'liter akses air bersih komunal berkelanjutan',
    rupiahPerUnitImpact: 1000,
    smartRecommendation:
      'Latih pemuda desa sebagai pengurus teknis wakaf air agar pemeliharaan pompa surya berlangsung mandiri.',
  },
  {
    goalNumber: 8,
    code: 'SDG 8',
    title: 'Pekerjaan Layak & Pertumbuhan Ekonomi',
    englishTitle: 'Decent Work & Economic Growth',
    accentHex: '#A21942',
    maqashidPillar: 'Hifzhul Mal (Menjaga & Memberdayakan Harta)',
    dalilShort: 'HR. Bukhari — Tangan di atas lebih baik daripada tangan di bawah; bekerja mandiri lebih mulia.',
    empowermentFocus: 'Gerobak usaha higienis, akad qardhul hasan tanpa riba, dan pembukuan digital BMT.',
    linkedCampaignIds: ['camp-5'],
    target2026Label: '80 Unit Usaha Mikro Mandiri Tumbuh Omzet >= 40% dalam 6 Bulan',
    unitImpactLabel: 'paket pelatihan manajemen kas & peralatan dagang',
    rupiahPerUnitImpact: 300000,
    smartRecommendation:
      'Sambungkan gerobak berkah binaan dengan vendor konsumsi posko Jum’at Barokah untuk menjamin serapan pasar awal.',
  },
  {
    goalNumber: 13,
    code: 'SDG 13',
    title: 'Penanganan Perubahan Iklim & Ketahanan Bencana',
    englishTitle: 'Climate Action',
    accentHex: '#3F7E44',
    maqashidPillar: 'Hifzhun Nasl (Menjaga Keturunan & Lingkungan)',
    dalilShort: 'QS. Al-A’raf: 56 — Janganlah kamu membuat kerusakan di muka bumi sesudah Allah memperbaikinya.',
    empowermentFocus: 'Respons cepat banjir/longsor Sumatera serta adaptasi kekeringan karst berbasis pompa surya.',
    linkedCampaignIds: ['camp-1', 'camp-3'],
    target2026Label: '2 Posko Siaga Hidrometeorologi & 100% Energi Surya di Sumur Wakaf',
    unitImpactLabel: 'paket kesiapsiagaan bencana & mitigasi ramah iklim',
    rupiahPerUnitImpact: 150000,
    smartRecommendation:
      'Perkuat stok perlengkapan evakuasi perahu karet & pelatihan SOP siaga banjir menjelang puncak musim hujan.',
  },
  {
    goalNumber: 17,
    code: 'SDG 17',
    title: 'Kemitraan untuk Mencapai Tujuan',
    englishTitle: 'Partnerships for the Goals',
    accentHex: '#19486A',
    maqashidPillar: 'Hifzhud Din (Menjaga Agama & Amanah)',
    dalilShort: "QS. Al-Ma'idah: 2 — Tolong-menolonglah kamu dalam mengerjakan kebajikan dan takwa.",
    empowermentFocus: 'Kolaborasi BAZNAS, DKM masjid, BMT syariah, tenaga medis, dan audit terbuka berbasis GPS.',
    linkedCampaignIds: ['camp-1', 'camp-2', 'camp-3', 'camp-4', 'camp-5', 'camp-6'],
    target2026Label: '6 Ekosistem Mitra Terverifikasi PSAK 109 & 100% Pelacakan Terbuka',
    unitImpactLabel: 'verifikasi posko kemitraan transparan GPS',
    rupiahPerUnitImpact: 100000,
    smartRecommendation:
      'Tingkatkan verifikasi silang antar komunitas relawan & tokoh lokal agar indeks kepercayaan muzaki tetap di atas 98%.',
  },
];

export interface ComputedSdgMetric {
  goal: SdgGoalDefinition;
  linkedCampaigns: Campaign[];
  totalRaised: number;
  totalTarget: number;
  fundingProgressPct: number;
  beneficiariesReached: number;
  beneficiariesTarget: number;
  verifiedMilestonesCount: number;
  sdgReadinessScore: number;
  priorityUrgency: 'Prioritas Tinggi' | 'Tumbuh Stabil' | 'Perlu Akselerasi';
}

export function computeSmartSdgMetrics(
  campaigns: Campaign[],
  milestones: ImpactMilestone[],
  profiles: VolunteerProfile[]
): {
  items: ComputedSdgMetric[];
  overallSmartScore: number;
  totalEmpowermentBeneficiaries: number;
  totalVerifiedSharePct: number;
  topPrioritySdg: ComputedSdgMetric;
} {
  const verifiedMilestonesAll = milestones.filter(
    (m) => m.verifiedByCommunity.status === 'terverifikasi'
  ).length;
  const totalVerifiedSharePct =
    milestones.length > 0 ? Math.round((verifiedMilestonesAll / milestones.length) * 100) : 100;

  const avgVolunteerReliability =
    profiles.length > 0
      ? profiles.reduce((acc, p) => acc + p.reliabilityScore, 0) / profiles.length
      : 96;

  const items: ComputedSdgMetric[] = SDG_GOALS_DATA.map((goal) => {
    const linkedCampaigns = campaigns.filter((c) => goal.linkedCampaignIds.includes(c.id));
    const totalRaised = linkedCampaigns.reduce((acc, c) => acc + c.currentAmount, 0);
    const totalTarget = Math.max(
      1,
      linkedCampaigns.reduce((acc, c) => acc + c.targetAmount, 0)
    );
    const fundingProgressPct = Math.min(100, Math.round((totalRaised / totalTarget) * 100));

    const beneficiariesReached = linkedCampaigns.reduce((acc, c) => acc + c.beneficiariesReached, 0);
    const beneficiariesTarget = Math.max(
      1,
      linkedCampaigns.reduce((acc, c) => acc + c.beneficiariesTarget, 0)
    );
    const impactProgressPct = Math.min(
      100,
      Math.round((beneficiariesReached / beneficiariesTarget) * 100)
    );

    const linkedMilestones = milestones.filter((m) =>
      goal.linkedCampaignIds.includes(m.campaignId)
    );
    const verifiedMilestonesCount = linkedMilestones.filter(
      (m) => m.verifiedByCommunity.status === 'terverifikasi'
    ).length;

    const sdgReadinessScore = Math.min(
      100,
      Math.round(
        fundingProgressPct * 0.45 +
          impactProgressPct * 0.35 +
          (linkedMilestones.length > 0
            ? (verifiedMilestonesCount / linkedMilestones.length) * 20
            : 18)
      )
    );

    const priorityUrgency: ComputedSdgMetric['priorityUrgency'] =
      fundingProgressPct < 80
        ? 'Prioritas Tinggi'
        : fundingProgressPct < 88
          ? 'Perlu Akselerasi'
          : 'Tumbuh Stabil';

    return {
      goal,
      linkedCampaigns,
      totalRaised,
      totalTarget,
      fundingProgressPct,
      beneficiariesReached,
      beneficiariesTarget,
      verifiedMilestonesCount,
      sdgReadinessScore,
      priorityUrgency,
    };
  });

  const avgSdgScore =
    items.reduce((acc, item) => acc + item.sdgReadinessScore, 0) / Math.max(1, items.length);
  const overallSmartScore = Math.min(
    100,
    Math.round(avgSdgScore * 0.75 + avgVolunteerReliability * 0.25)
  );

  const totalEmpowermentBeneficiaries = campaigns.reduce(
    (acc, c) => acc + c.beneficiariesReached,
    0
  );

  const topPrioritySdg = [...items].sort(
    (a, b) => a.fundingProgressPct - b.fundingProgressPct
  )[0];

  return {
    items,
    overallSmartScore,
    totalEmpowermentBeneficiaries,
    totalVerifiedSharePct,
    topPrioritySdg,
  };
}
