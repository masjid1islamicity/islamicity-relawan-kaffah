import React, { useState, useEffect } from 'react';
import {
  Download,
  ShieldCheck,
  Eye,
  FileCheck2,
  Printer,
  CheckCircle2,
  X,
  FileSignature,
  Loader2,
  Lock
} from 'lucide-react';
import { Campaign, DonationTransaction, ImpactMilestone } from '../types';
import { formatRupiah } from '../utils/formatters';
import { INITIAL_CAMPAIGNS, INITIAL_MILESTONES } from '../data/initialData';
import {
  exportImpactZakatTransparencyPdf,
  exportBszReceiptPdf,
  generateVerificationQrDataUrl,
  PdfExportResult
} from '../utils/impactZakatPdf';

interface AuditedReportsViewProps {
  transactions: DonationTransaction[];
  campaigns?: Campaign[];
  milestones?: ImpactMilestone[];
  onPdfExported?: (result: PdfExportResult) => void;
}

export const AuditedReportsView: React.FC<AuditedReportsViewProps> = ({
  transactions,
  campaigns = INITIAL_CAMPAIGNS,
  milestones = INITIAL_MILESTONES,
  onPdfExported,
}) => {
  const [selectedReceipt, setSelectedReceipt] = useState<DonationTransaction | null>(null);
  const [receiptQrDataUrl, setReceiptQrDataUrl] = useState<string>('');
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [lastExportResult, setLastExportResult] = useState<PdfExportResult | null>(null);

  useEffect(() => {
    let active = true;
    if (!selectedReceipt) {
      setReceiptQrDataUrl('');
      return;
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://islamicity.org';
    const verifyUrl = `${origin}/?verify=bsz&receipt=${encodeURIComponent(selectedReceipt.receiptNumber)}`;
    generateVerificationQrDataUrl(verifyUrl).then((url) => {
      if (active) setReceiptQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [selectedReceipt]);

  const reportsList = [
    {
      id: 'rep-2026-09',
      title: 'Laporan Audit Akuntabilitas Pekan ke-2 September 2026',
      period: '1 - 15 September 2026',
      totalDisbursed: 136000000,
      auditor: 'KAP Syariah Haryono & Rekan (Opini: Wajar Tanpa Pengecualian)',
      status: 'Terverifikasi PSAK 109',
    },
    {
      id: 'rep-2026-08',
      title: 'Laporan Penyaluran Tanggap Darurat Bencana Alam Sumatera & Pantura',
      period: 'Agustus 2026',
      totalDisbursed: 242000000,
      auditor: 'Dewan Pengawas Syariah BAZNAS Wilayah',
      status: 'Terverifikasi PSAK 109',
    },
    {
      id: 'rep-2026-07',
      title: 'Laporan Akuntabilitas Semester I 2026 (Zakat, Infaq, Sedekah, Wakaf)',
      period: 'Januari - Juni 2026',
      totalDisbursed: 890000000,
      auditor: 'Kantor Akuntan Publik Independen Terdaftar OJK & Kemenag',
      status: 'Wajar Tanpa Pengecualian (WTP)',
    },
  ];

  const handleExportMasterPdf = async () => {
    if (exportingId) return;
    setExportingId('master');
    try {
      const result = await exportImpactZakatTransparencyPdf({
        campaigns,
        transactions,
        milestones,
        timeRange: 'all',
      });
      setLastExportResult(result);
      onPdfExported?.(result);
    } finally {
      setExportingId(null);
    }
  };

  const handleExportPeriodicalReport = async (rep: (typeof reportsList)[0]) => {
    if (exportingId) return;
    setExportingId(rep.id);
    try {
      const result = await exportImpactZakatTransparencyPdf({
        campaigns,
        transactions,
        milestones,
        reportTitle: rep.title.toUpperCase(),
        reportPeriod: rep.period,
        auditorName: rep.auditor,
      });
      setLastExportResult(result);
      onPdfExported?.(result);
    } finally {
      setExportingId(null);
    }
  };

  const handleExportBszPdf = async (trx: DonationTransaction) => {
    if (exportingId) return;
    setExportingId(`bsz-${trx.id}`);
    try {
      const result = await exportBszReceiptPdf(trx);
      setLastExportResult(result);
      onPdfExported?.(result);
    } finally {
      setExportingId(null);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-400">
              <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Transparansi Publik & Kepatuhan Regulasi</span>
            </div>
            <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
              Pusat Laporan Akuntabilitas & Bukti Setor Zakat Sah
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl leading-relaxed">
              Seluruh laporan keuangan disusun berdasarkan standar PSAK 109 (Akuntansi Zakat dan Infak/Sedekah), diaudit secara independen, dan dilengkapi tanda tangan digital kriptografis SHA-256 serta QR Code verifikasi.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-3.5 py-2.5 rounded-xl text-xs text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold">Opini Audit: WTP</div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Wajar Tanpa Pengecualian</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportMasterPdf}
              disabled={exportingId !== null}
              className="flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {exportingId === 'master' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSignature className="w-4 h-4" />
              )}
              <span>
                {exportingId === 'master'
                  ? 'Menandatangani PDF...'
                  : 'Ekspor Ringkasan Dampak & Zakat (PDF)'}
              </span>
            </button>
          </div>
        </div>

        {/* Last Exported Digital Signature Confirmation */}
        {lastExportResult && (
          <div className="mt-4 pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Berhasil mengekspor <strong>{lastExportResult.filename}</strong> dengan tanda tangan digital SHA-256.
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-stone-500 dark:text-stone-400">
              <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Digest: {lastExportResult.signatureHash.slice(0, 12).toUpperCase()}...
                {lastExportResult.signatureHash.slice(-8).toUpperCase()}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Audited Periodical Reports */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reportsList.map((rep) => {
          const isExportingThis = exportingId === rep.id;
          return (
            <div
              key={rep.id}
              className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs flex flex-col justify-between hover:border-emerald-500/60 transition-all space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>{rep.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-stone-500 dark:text-stone-400">{rep.period}</span>
                </div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 line-clamp-2">
                  {rep.title}
                </h3>
                <div className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold tabular-nums">
                  Total Tersalurkan: {formatRupiah(rep.totalDisbursed)}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400">
                  Auditor: {rep.auditor}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleExportPeriodicalReport(rep)}
                disabled={exportingId !== null}
                className="w-full flex items-center justify-center gap-1.5 bg-stone-100 dark:bg-stone-800 hover:bg-emerald-700 dark:hover:bg-emerald-700 hover:text-white text-stone-800 dark:text-stone-200 disabled:opacity-60 text-xs font-semibold py-2.5 px-3 rounded-lg transition-all cursor-pointer whitespace-nowrap"
              >
                {isExportingThis ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {isExportingThis ? 'Membuat PDF...' : 'Unduh PDF Bertanda Tangan Digital'}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Donor Transactions & Official Receipts (BSZ) */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Bukti Setor Zakat (BSZ) Digital Terverifikasi
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Dokumen sah bertanda tangan digital & QR Code untuk lampiran SPT Tahunan Pribadi atau Badan
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400 font-semibold bg-stone-50/50 dark:bg-stone-800/40">
                <th className="py-2.5 px-3">No. BSZ Resmi</th>
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 px-3">Muzaki / Donatur</th>
                <th className="py-2.5 px-3">Jenis Ibadah</th>
                <th className="py-2.5 px-3 text-right">Nominal Zakat</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800 text-stone-700 dark:text-stone-300">
              {transactions.map((trx) => (
                <tr key={trx.id} className="hover:bg-stone-50/80 dark:hover:bg-stone-800/50 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-emerald-800 dark:text-emerald-400 tabular-nums">
                    {trx.receiptNumber}
                  </td>
                  <td className="py-3 px-3 text-stone-500 dark:text-stone-400 tabular-nums">
                    {trx.timestamp}
                  </td>
                  <td className="py-3 px-3 font-medium text-stone-900 dark:text-stone-100">
                    {trx.donorName}
                  </td>
                  <td className="py-3 px-3 capitalize">
                    {trx.donationType.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-3 font-bold text-emerald-700 dark:text-emerald-400 text-right tabular-nums">
                    {formatRupiah(trx.amount)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(trx)}
                        className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-200 font-semibold bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau BSZ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportBszPdf(trx)}
                        disabled={exportingId !== null}
                        title="Unduh BSZ PDF Bertanda Tangan Digital"
                        className="inline-flex items-center gap-1 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 font-semibold bg-stone-100 dark:bg-stone-800 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 cursor-pointer whitespace-nowrap disabled:opacity-60"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Receipt Dialog */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-stone-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setSelectedReceipt(null)}
              aria-label="Tutup pratinjau BSZ"
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Official BSZ Certificate Layout */}
            <div className="border-2 border-emerald-800/40 dark:border-emerald-700/50 p-5 rounded-xl bg-stone-50/70 dark:bg-stone-950/60">
              <div className="text-center border-b-2 border-emerald-900 dark:border-emerald-700 pb-3 mb-3">
                <div className="text-xs font-bold text-emerald-950 dark:text-emerald-300 uppercase tracking-widest font-serif">
                  LEMBAGA AMIL ZAKAT & INFAQ ISLAMICITY RELAWAN
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400">
                  Izin Operasional Kemenag No. 492/2024 · Standar BAZNAS RI
                </div>
                <h3 className="text-base font-extrabold text-emerald-900 dark:text-emerald-200 mt-2 tracking-wide font-serif">
                  BUKTI SETOR ZAKAT (BSZ) DIGITAL
                </h3>
                <div className="text-xs font-mono font-bold text-stone-700 dark:text-stone-300 tabular-nums">
                  No: {selectedReceipt.receiptNumber}
                </div>
              </div>

              <div className="space-y-2 text-xs text-stone-800 dark:text-stone-200">
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500 dark:text-stone-400">Nama Muzaki/Donatur:</span>
                  <span className="font-bold text-right">{selectedReceipt.donorName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500 dark:text-stone-400">Jenis Ibadah:</span>
                  <span className="font-semibold uppercase text-right">
                    {selectedReceipt.donationType.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500 dark:text-stone-400">Inisiatif Penyaluran:</span>
                  <span className="font-semibold text-right max-w-[230px] truncate">
                    {selectedReceipt.campaignTitle}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500 dark:text-stone-400">Metode Pembayaran:</span>
                  <span className="font-semibold text-right">
                    {selectedReceipt.paymentMethod.toUpperCase()} (0% Admin)
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500 dark:text-stone-400">Waktu Transaksi:</span>
                  <span className="tabular-nums text-right">{selectedReceipt.timestamp}</span>
                </div>

                <div className="border-t border-emerald-800/30 dark:border-emerald-700/40 pt-2 flex justify-between text-sm font-bold text-emerald-900 dark:text-emerald-300 tabular-nums">
                  <span>Jumlah Disetorkan:</span>
                  <span>{formatRupiah(selectedReceipt.amount)}</span>
                </div>
              </div>

              {/* Stamp & real QR code verification */}
              <div className="mt-4 pt-3 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
                <div className="text-[10px] text-stone-500 dark:text-stone-400 max-w-[220px] leading-relaxed">
                  *Bukti setor ini bertanda tangan digital SHA-256 dan diakui sah oleh Ditjen Pajak RI sebagai pengurang penghasilan bruto SPT PPh Pasal 22.
                </div>
                <div className="text-center shrink-0">
                  {receiptQrDataUrl ? (
                    <img
                      src={receiptQrDataUrl}
                      alt={`QR Verifikasi ${selectedReceipt.receiptNumber}`}
                      className="w-16 h-16 rounded border border-emerald-700/30 bg-white p-0.5 mx-auto"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-stone-200 dark:bg-stone-800 rounded mx-auto" />
                  )}
                  <div className="text-[9px] text-emerald-800 dark:text-emerald-400 font-bold mt-1">
                    QR TERVERIFIKASI
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="flex items-center gap-1.5 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportBszPdf(selectedReceipt)}
                disabled={exportingId !== null}
                className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <FileSignature className="w-4 h-4" />
                <span>Unduh BSZ PDF (TTD Digital)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="bg-stone-800 dark:bg-stone-700 hover:bg-stone-700 dark:hover:bg-stone-600 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
