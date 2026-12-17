import React, { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Globe2,
  Sparkles,
  TrendingUp,
  Users,
  ShieldCheck,
  HeartHandshake,
  FileText,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lightbulb,
  Calculator,
  BookOpen,
  Layers,
} from 'lucide-react';
import {
  Campaign,
  DonationTransaction,
  ImpactMilestone,
  MaqashidPillar,
  VolunteerProfile,
} from '../types';
import { computeSmartSdgMetrics } from '../data/sdgsData';
import { formatNumber, formatRupiah } from '../utils/formatters';

interface SmartSdgsImpactModuleProps {
  campaigns: Campaign[];
  milestones: ImpactMilestone[];
  transactions: DonationTransaction[];
  profiles: VolunteerProfile[];
  onOpenDonateModal: (campaign: Campaign, amount?: number) => void;
  onOpenZakatCalculator?: () => void;
  onNavigateToTracking?: () => void;
  onNotifyAction?: (title: string, message: string) => void;
}

const MAQASHID_FILTERS: Array<{ id: 'all' | MaqashidPillar; label: string }> = [
  { id: 'all', label: 'Semua Pilar Maqashid' },
  { id: 'Hifzhun Nafs (Menjaga Jiwa)', label: 'Hifzhun Nafs (Jiwa)' },
  { id: 'Hifzhul Mal (Menjaga & Memberdayakan Harta)', label: 'Hifzhul Mal (Ekonomi)' },
  { id: "Hifzhul 'Aql (Menjaga Akal)", label: "Hifzhul 'Aql (Ilmu)" },
  { id: 'Hifzhun Nasl (Menjaga Keturunan & Lingkungan)', label: 'Hifzhun Nasl (Lingkungan)' },
  { id: 'Hifzhud Din (Menjaga Agama & Amanah)', label: 'Hifzhud Din (Amanah)' },
];

const SIMULATOR_PRESETS = [100000, 250000, 500000, 1000000, 2500000];

export const SmartSdgsImpactModule: React.FC<SmartSdgsImpactModuleProps> = ({
  campaigns,
  milestones,
  transactions,
  profiles,
  onOpenDonateModal,
  onOpenZakatCalculator,
  onNavigateToTracking,
  onNotifyAction,
}) => {
  const [selectedPillar, setSelectedPillar] = useState<'all' | MaqashidPillar>('all');
  const [selectedGoalNumber, setSelectedGoalNumber] = useState<number>(1);
  const [simAmount, setSimAmount] = useState<number>(500000);

  const sdgSummary = useMemo(
    () => computeSmartSdgMetrics(campaigns, milestones, profiles),
    [campaigns, milestones, profiles]
  );

  const filteredItems = useMemo(() => {
    if (selectedPillar === 'all') return sdgSummary.items;
    return sdgSummary.items.filter((item) => item.goal.maqashidPillar === selectedPillar);
  }, [sdgSummary.items, selectedPillar]);

  const activeInspector = useMemo(() => {
    return (
      filteredItems.find((i) => i.goal.goalNumber === selectedGoalNumber) ||
      filteredItems[0] ||
      sdgSummary.items[0]
    );
  }, [filteredItems, selectedGoalNumber, sdgSummary.items]);

  // Empowerment Spectrum Analytics: Emergency Relief vs Productive Empowerment
  const empowermentStats = useMemo(() => {
    const totalCampaignFunds = Math.max(
      1,
      campaigns.reduce((acc, c) => acc + c.currentAmount, 0)
    );
    const productiveIds = new Set(['camp-2', 'camp-3', 'camp-5']);
    const productiveFunds = campaigns
      .filter((c) => productiveIds.has(c.id))
      .reduce((acc, c) => acc + c.currentAmount, 0);
    const reliefFunds = totalCampaignFunds - productiveFunds;

    const productiveSharePct = Math.round((productiveFunds / totalCampaignFunds) * 100);
    const reliefSharePct = 100 - productiveSharePct;

    const totalVolunteerHours = profiles.reduce((acc, p) => acc + p.stats.totalHours, 0);
    const totalTransactionsValue = transactions.reduce((acc, t) => acc + t.amount, 0);

    return {
      totalCampaignFunds,
      productiveFunds,
      reliefFunds,
      productiveSharePct,
      reliefSharePct,
      totalVolunteerHours,
      totalTransactionsValue,
    };
  }, [campaigns, profiles, transactions]);

  const simulatedUnits = useMemo(() => {
    if (!activeInspector) return 0;
    return Math.max(1, Math.floor(simAmount / activeInspector.goal.rupiahPerUnitImpact));
  }, [simAmount, activeInspector]);

  const handleExportSdgPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFillColor(6, 78, 59);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('ISLAMICITY RELAWAN - LAPORAN DAMPAK SDGs CERDAS BERDAYA', 14, 15);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Penyelarasan Maqashid Syariah & UN SDGs 2030 | Dicetak: ${new Date().toLocaleString('id-ID')}`,
      14,
      24
    );

    doc.setTextColor(28, 25, 23);
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Indeks Kesiapan SDGs: ${sdgSummary.overallSmartScore}/100 | Penerima Manfaat: ${formatNumber(
        sdgSummary.totalEmpowermentBeneficiaries
      )} Jiwa | Verifikasi GPS: ${sdgSummary.totalVerifiedSharePct}%`,
      14,
      44
    );

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Alokasi Dana Produktif & Jariyah: ${formatRupiah(empowermentStats.productiveFunds)} (${
        empowermentStats.productiveSharePct
      }%) | Respons Darurat & Pangan: ${formatRupiah(empowermentStats.reliefFunds)} (${
        empowermentStats.reliefSharePct
      }%)`,
      14,
      51
    );

    let y = 62;
    doc.setFillColor(245, 245, 244);
    doc.rect(14, y - 5, 182, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Tujuan SDG', 16, y);
    doc.text('Pilar Maqashid Syariah', 72, y);
    doc.text('Capaian Dana', 132, y);
    doc.text('Skor Berdaya', 168, y);
    y += 7;

    doc.setFont('helvetica', 'normal');
    sdgSummary.items.forEach((item) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(`${item.goal.code}: ${item.goal.title}`.slice(0, 32), 16, y);
      doc.text(item.goal.maqashidPillar.slice(0, 30), 72, y);
      doc.text(`${item.fundingProgressPct}% (${formatNumber(item.beneficiariesReached)} jiwa)`, 132, y);
      doc.text(`${item.sdgReadinessScore}/100`, 168, y);
      y += 7;
    });

    doc.save(`Laporan-SDGs-Cerdas-Berdaya-Islamicity.pdf`);
    onNotifyAction?.(
      'Laporan Dampak SDGs (PDF) Terunduh',
      'Ringkasan penyelarasan program relawan terhadap SDGs & Maqashid Syariah berhasil diekspor.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-900 text-white rounded-2xl border border-emerald-800/50 p-6 sm:p-7 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-900/70 border border-emerald-700/60 px-3 py-1 rounded-full">
              <Globe2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Sinergi Global SDGs 2030 & Pilar Maqashid Syariah</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              SDGs Cerdas Berdaya — Pemetaan Dampak & Kemandirian Umat
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Pantau kontribusi nyata setiap rupiah zakat, infaq, sedekah, dan jam bakti relawan dalam mencapai target pembangunan berkelanjutan (SDGs) sekaligus menjaga lima kemaslahatan pokok umat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenZakatCalculator && (
              <button
                type="button"
                onClick={onOpenZakatCalculator}
                className="px-4 py-2.5 rounded-xl bg-stone-800/90 hover:bg-stone-700 text-amber-200 border border-amber-400/40 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-amber-400" />
                <span>Kalkulator Zakat</span>
              </button>
            )}
            {onNavigateToTracking && (
              <button
                type="button"
                onClick={onNavigateToTracking}
                className="px-4 py-2.5 rounded-xl bg-stone-800/90 hover:bg-stone-700 text-stone-100 border border-stone-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4 text-emerald-400" />
                <span>Audit GPS Lapangan</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportSdgPdf}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-extrabold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Unduh Laporan SDGs (PDF)</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Indeks SDGs Berdaya</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {sdgSummary.overallSmartScore}
            <span className="text-sm font-semibold text-stone-400"> / 100</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            Integrasi pendanaan, dampak & audit
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Total Dana Tersinergi</span>
            <HeartHandshake className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums truncate">
            {formatRupiah(empowermentStats.totalCampaignFunds)}
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
            {empowermentStats.productiveSharePct}% dialokasikan untuk pemberdayaan jangka panjang
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Jiwa Terberdayakan</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {formatNumber(sdgSummary.totalEmpowermentBeneficiaries)} Jiwa
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
            Didukung {formatNumber(empowermentStats.totalVolunteerHours)} jam bakti relawan
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Prioritas Cerdas Berikutnya</span>
            <Lightbulb className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-lg sm:text-xl font-extrabold text-stone-900 dark:text-stone-100 truncate">
            {sdgSummary.topPrioritySdg.goal.code}: {sdgSummary.topPrioritySdg.goal.title}
          </div>
          <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
            Capaian saat ini {sdgSummary.topPrioritySdg.fundingProgressPct}% — butuh akselerasi
          </div>
        </div>
      </div>

      {/* Maqashid Syariah Pillar Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 text-xs">
        {MAQASHID_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSelectedPillar(f.id)}
            className={`px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedPillar === f.id
                ? 'bg-emerald-800 dark:bg-emerald-600 text-white'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Main Matrix & Smart Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: SDG Cards Grid (7/12) */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const isSelected = activeInspector?.goal.goalNumber === item.goal.goalNumber;
            return (
              <button
                key={item.goal.goalNumber}
                type="button"
                onClick={() => setSelectedGoalNumber(item.goal.goalNumber)}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                  isSelected
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-600 dark:border-emerald-500 shadow-sm'
                    : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="space-y-2.5 w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-10 h-10 rounded-xl text-white font-extrabold text-sm flex items-center justify-center shrink-0 tabular-nums shadow-xs"
                        style={{ backgroundColor: item.goal.accentHex }}
                      >
                        {item.goal.goalNumber}
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
                          {item.goal.code}
                        </div>
                        <h3 className="text-sm font-extrabold text-stone-900 dark:text-stone-100 leading-snug">
                          {item.goal.title}
                        </h3>
                      </div>
                    </div>

                    <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                      {item.sdgReadinessScore}/100
                    </span>
                  </div>

                  <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    {item.goal.maqashidPillar}
                  </div>

                  <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                    {item.goal.empowermentFocus}
                  </p>
                </div>

                <div className="space-y-1.5 w-full pt-1">
                  <div className="flex items-center justify-between text-[11px] tabular-nums">
                    <span className="text-stone-500 dark:text-stone-400">
                      {formatNumber(item.beneficiariesReached)} jiwa terbantu
                    </span>
                    <span className="font-bold text-stone-800 dark:text-stone-200">
                      {item.fundingProgressPct}% tercapai
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${item.fundingProgressPct}%`,
                        backgroundColor: item.goal.accentHex,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Active SDG Detail & Smart Action Inspector (5/12) */}
        {activeInspector && (
          <div className="lg:col-span-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 lg:sticky lg:top-24">
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-2xl text-white font-extrabold text-lg flex items-center justify-center shrink-0 tabular-nums"
                  style={{ backgroundColor: activeInspector.goal.accentHex }}
                >
                  {activeInspector.goal.goalNumber}
                </div>
                <div>
                  <div className="text-xs font-bold text-stone-500 dark:text-stone-400">
                    {activeInspector.goal.code} · {activeInspector.goal.englishTitle}
                  </div>
                  <h2 className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
                    {activeInspector.goal.title}
                  </h2>
                </div>
              </div>

              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                  activeInspector.priorityUrgency === 'Prioritas Tinggi'
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                {activeInspector.priorityUrgency}
              </span>
            </div>

            {/* Maqashid & Dalil Box */}
            <div className="rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-800 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Landasan {activeInspector.goal.maqashidPillar}</span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed italic">
                “{activeInspector.goal.dalilShort}”
              </p>
            </div>

            {/* Target & Smart Recommendation */}
            <div className="space-y-3 text-xs">
              <div>
                <div className="font-bold text-stone-900 dark:text-stone-100 mb-1">
                  Target Dampak 2026
                </div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  {activeInspector.goal.target2026Label}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Rekomendasi Aksi Cerdas Berdaya</span>
                </div>
                <p className="text-stone-700 dark:text-stone-200 leading-relaxed">
                  {activeInspector.goal.smartRecommendation}
                </p>
              </div>
            </div>

            {/* Linked Programs with Direct Action */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-900 dark:text-stone-100">
                <span>Program Lapangan Terhubung ({activeInspector.linkedCampaigns.length})</span>
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                  {activeInspector.verifiedMilestonesCount} bukti GPS terverifikasi
                </span>
              </div>

              <div className="space-y-2">
                {activeInspector.linkedCampaigns.slice(0, 3).map((camp) => {
                  const pct = Math.min(
                    100,
                    Math.round((camp.currentAmount / camp.targetAmount) * 100)
                  );
                  return (
                    <div
                      key={camp.id}
                      className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                          {camp.title}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                          {formatRupiah(camp.currentAmount)} ({pct}%) · {formatNumber(camp.beneficiariesReached)} jiwa
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenDonateModal(camp)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold shrink-0 transition-colors cursor-pointer"
                      >
                        Dukung
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom: Empowerment Transformation Spectrum & Interactive SDGs Impact Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Empowerment Spectrum (6/12) */}
        <div className="lg:col-span-6 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3.5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <Layers className="w-4 h-4" />
                <span>Spektrum Transformasi Kemandirian</span>
              </div>
              <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100 mt-0.5">
                Dari Bantuan Karitatif Menuju Mustahik Berdaya
              </h2>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  1. Pemberdayaan Produktif, Wakaf Air & Beasiswa (Jariyah)
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {empowermentStats.productiveSharePct}% ({formatRupiah(empowermentStats.productiveFunds)})
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                  style={{ width: `${empowermentStats.productiveSharePct}%` }}
                />
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Mencakup modal usaha gerobak berkah bebas riba (SDG 1 & 8), wakaf sumur bor surya (SDG 6), dan beasiswa tahfidz yatim (SDG 4).
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  2. Respons Darurat Bencana, Pangan & Klinik Medis
                </span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {empowermentStats.reliefSharePct}% ({formatRupiah(empowermentStats.reliefFunds)})
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500"
                  style={{ width: `${empowermentStats.reliefSharePct}%` }}
                />
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Menjamin perlindungan jiwa seketika bagi penyintas banjir, lansia dhuafa, dan jamaah Jum’at Barokah (SDG 2, 3, & 13).
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-stone-100 dark:border-stone-800 text-center tabular-nums">
              <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50">
                <div className="text-base font-extrabold text-stone-900 dark:text-stone-100">
                  64 / 80
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                  UMKM Zakat Produktif
                </div>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50">
                <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                  {sdgSummary.totalVerifiedSharePct}%
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                  Audit Komunitas & GPS
                </div>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50">
                <div className="text-base font-extrabold text-stone-900 dark:text-stone-100">
                  0%
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                  Potongan Biaya Admin
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive SDGs Impact Simulator (6/12) */}
        <div className="lg:col-span-6 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3.5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Simulator Efek Berdaya SDGs</span>
              </div>
              <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100 mt-0.5">
                Hitung Dampak Nyata Zakat & Sedekah Anda
              </h2>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone-700 dark:text-stone-300">
                Nominal Kontribusi ({activeInspector?.goal.code})
              </span>
              <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatRupiah(simAmount)}
              </span>
            </div>

            <input
              type="range"
              min={50000}
              max={5000000}
              step={50000}
              value={simAmount}
              onChange={(e) => setSimAmount(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />

            <div className="flex flex-wrap gap-2">
              {SIMULATOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSimAmount(preset)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                    simAmount === preset
                      ? 'bg-emerald-700 text-white'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {formatRupiah(preset)}
                </button>
              ))}
            </div>
          </div>

          {activeInspector && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Estimasi Output Terukur ({activeInspector.goal.title})</span>
              </div>
              <div className="text-xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
                ± {formatNumber(simulatedUnits)} {activeInspector.goal.unitImpactLabel}
              </div>
              <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                Kontribusi ini langsung tercatat pada program{' '}
                <strong>{activeInspector.linkedCampaigns[0]?.title}</strong> dengan pelacakan GPS real-time dan transparansi PSAK 109.
              </p>
            </div>
          )}

          {activeInspector?.linkedCampaigns[0] && (
            <button
              type="button"
              onClick={() => onOpenDonateModal(activeInspector.linkedCampaigns[0], simAmount)}
              className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Salurkan {formatRupiah(simAmount)} untuk {activeInspector.goal.code}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
