import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  MapPin,
  QrCode,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Navigation,
  Camera,
  CameraOff,
  LogIn,
  LogOut,
  Download,
  Copy,
  Check,
  Users,
  Award,
  Search,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  ClipboardList,
  Compass,
  Radio,
} from 'lucide-react';
import {
  AttendanceVerificationMethod,
  PoskoAttendanceRecord,
  PoskoCheckpoint,
  VolunteerProfile,
} from '../types';
import {
  POSKO_CHECKPOINTS,
  buildPoskoQrPayload,
  calculateHaversineMeters,
  createInitialAttendanceRecords,
  parsePoskoQrInput,
} from '../data/poskoAttendanceData';

const STORAGE_KEY = 'islamicity_posko_attendance_v1';

interface VolunteerPoskoAttendanceModuleProps {
  profiles: VolunteerProfile[];
  currentVolunteer: VolunteerProfile;
  onAwardAttendanceXp?: (
    volunteerId: string,
    xpEarned: number,
    hoursAdded: number,
    poskoName: string
  ) => void;
  onNotifyAction?: (title: string, message: string) => void;
  onNavigateToFieldTasks?: () => void;
}

interface DetectedGpsState {
  lat: number;
  lng: number;
  accuracyMeters: number;
  sourceLabel: string;
  capturedAt: string;
}

function formatWibTime(date: Date): string {
  return `${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDurationClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}j ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}d`;
}

export const VolunteerPoskoAttendanceModule: React.FC<VolunteerPoskoAttendanceModuleProps> = ({
  profiles,
  currentVolunteer,
  onAwardAttendanceXp,
  onNotifyAction,
  onNavigateToFieldTasks,
}) => {
  const today = useMemo(() => new Date(), []);

  const [records, setRecords] = useState<PoskoAttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return createInitialAttendanceRecords(today);
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage error
    }
  }, [records]);

  // Selection state
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<string>(currentVolunteer.id);
  const [selectedPoskoId, setSelectedPoskoId] = useState<string>(POSKO_CHECKPOINTS[0].id);
  const [notesInput, setNotesInput] = useState<string>('');
  const [checkoutNotesInput, setCheckoutNotesInput] = useState<string>('');

  // Geolocation state
  const [gpsState, setGpsState] = useState<DetectedGpsState | null>(null);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string>('');

  // QR Code generation & scanning state
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrInputToken, setQrInputToken] = useState<string>('');
  const [verifiedQrPoskoId, setVerifiedQrPoskoId] = useState<string | null>(null);
  const [qrFeedback, setQrFeedback] = useState<string>('');
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);

  // Camera scanner state
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Rekapitulasi filters & view
  const [recapTab, setRecapTab] = useState<'relawan' | 'riwayat'>('riwayat');
  const [filterPoskoId, setFilterPoskoId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const activeVolunteer = useMemo(
    () => profiles.find((p) => p.id === selectedVolunteerId) || currentVolunteer,
    [profiles, selectedVolunteerId, currentVolunteer]
  );

  const selectedPosko: PoskoCheckpoint = useMemo(
    () => POSKO_CHECKPOINTS.find((p) => p.id === selectedPoskoId) || POSKO_CHECKPOINTS[0],
    [selectedPoskoId]
  );

  // Active ongoing shift for selected volunteer
  const activeShiftRecord = useMemo(
    () => records.find((r) => r.volunteerId === activeVolunteer.id && r.status === 'bertugas') || null,
    [records, activeVolunteer.id]
  );

  // Live timer tick when an active shift is running
  useEffect(() => {
    const hasOngoing = records.some((r) => r.status === 'bertugas');
    if (!hasOngoing) return;
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [records]);

  // Generate QR Code data URL for selected Posko
  useEffect(() => {
    let active = true;
    const payload = buildPoskoQrPayload(selectedPosko);
    QRCode.toDataURL(payload, {
      width: 320,
      margin: 2,
      color: {
        dark: '#064e3b',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [selectedPosko]);

  // Clean up camera stream on unmount or close
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Live camera QR scan loop (uses native BarcodeDetector when available)
  useEffect(() => {
    if (!isCameraOpen) return;
    let cancelled = false;
    let scanTimer: number | undefined;

    const startCameraAndScan = async () => {
      setCameraError('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Peramban tidak mendukung akses kamera. Gunakan verifikasi token QR di bawah.');
        setIsCameraOpen(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const BarcodeDetectorCtor = (window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
          };
        }).BarcodeDetector;

        if (!BarcodeDetectorCtor) {
          setCameraError(
            'Kamera aktif. Detektor QR otomatis belum didukung peramban ini — klik tombol Scan Cepat QR atau masukkan kode posko.'
          );
          return;
        }

        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        const pollScan = async () => {
          if (cancelled || !videoRef.current || videoRef.current.readyState < 2) {
            if (!cancelled) scanTimer = window.setTimeout(pollScan, 500);
            return;
          }
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0 && barcodes[0].rawValue) {
              const matched = parsePoskoQrInput(barcodes[0].rawValue, POSKO_CHECKPOINTS);
              if (matched) {
                setSelectedPoskoId(matched.id);
                setVerifiedQrPoskoId(matched.id);
                setQrInputToken(matched.qrToken);
                setQrFeedback(`QR Terverifikasi via Kamera: ${matched.name} (${matched.code})`);
                stopCamera();
                return;
              }
            }
          } catch {
            // Continue polling
          }
          if (!cancelled) {
            scanTimer = window.setTimeout(pollScan, 450);
          }
        };
        scanTimer = window.setTimeout(pollScan, 400);
      } catch {
        setCameraError(
          'Izin kamera ditolak atau perangkat kamera tidak tersedia. Gunakan verifikasi token QR atau Scan Cepat.'
        );
        setIsCameraOpen(false);
      }
    };

    startCameraAndScan();

    return () => {
      cancelled = true;
      if (scanTimer) window.clearTimeout(scanTimer);
    };
  }, [isCameraOpen]);

  // Distance calculation from current GPS reading to selected Posko
  const distanceToPosko = useMemo(() => {
    if (!gpsState) return null;
    return calculateHaversineMeters(
      gpsState.lat,
      gpsState.lng,
      selectedPosko.lat,
      selectedPosko.lng
    );
  }, [gpsState, selectedPosko]);

  const isWithinGeofence =
    distanceToPosko !== null && distanceToPosko <= selectedPosko.radiusMeters;
  const isQrVerifiedForSelectedPosko = verifiedQrPoskoId === selectedPosko.id;

  const handleDetectDeviceGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Geolocation tidak didukung pada peramban ini.');
      return;
    }

    setIsDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsDetectingGps(false);
        setGpsState({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round(position.coords.accuracy || 15),
          sourceLabel: 'GPS Perangkat Real-time',
          capturedAt: formatWibTime(new Date()),
        });
      },
      (err) => {
        setIsDetectingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            'Izin lokasi ditolak. Aktifkan izin lokasi atau gunakan tombol Titik Posko (Simulasi Lapangan) untuk uji coba.'
          );
        } else {
          setGpsError(
            'Sinyal GPS perangkat tidak tersedia saat ini. Gunakan tombol Titik Posko (Simulasi Lapangan) untuk simulasi check-in.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleSimulatePoskoGps = () => {
    setGpsError('');
    // Offset ~35–55 meters inside the selected posko geofence
    const jitterLat = (Math.random() - 0.5) * 0.0005;
    const jitterLng = (Math.random() - 0.5) * 0.0005;
    setGpsState({
      lat: Number((selectedPosko.lat + jitterLat).toFixed(6)),
      lng: Number((selectedPosko.lng + jitterLng).toFixed(6)),
      accuracyMeters: 12,
      sourceLabel: `GPS Lapangan (${selectedPosko.code})`,
      capturedAt: formatWibTime(new Date()),
    });
  };

  const handleVerifyQrInput = (rawVal?: string) => {
    const val = rawVal ?? qrInputToken;
    const matched = parsePoskoQrInput(val, POSKO_CHECKPOINTS);
    if (!matched) {
      setQrFeedback('Kode / Token QR posko tidak dikenali. Periksa token pada poster QR posko.');
      return;
    }
    setSelectedPoskoId(matched.id);
    setVerifiedQrPoskoId(matched.id);
    setQrInputToken(matched.qrToken);
    setQrFeedback(`QR Terverifikasi: ${matched.name} (${matched.code})`);
  };

  const handleQuickScanSelectedPoskoQr = () => {
    const payload = buildPoskoQrPayload(selectedPosko);
    handleVerifyQrInput(payload);
  };

  const handleCheckIn = () => {
    if (activeShiftRecord) return;
    if (!gpsState && !isQrVerifiedForSelectedPosko) {
      setGpsError('Lakukan verifikasi Geolokasi GPS atau Pindai QR Posko terlebih dahulu.');
      return;
    }

    const now = new Date();
    const method: AttendanceVerificationMethod =
      gpsState && isQrVerifiedForSelectedPosko
        ? 'gps_qr'
        : isQrVerifiedForSelectedPosko
          ? 'qr_kiosk'
          : 'gps_only';

    const newRecord: PoskoAttendanceRecord = {
      id: `att-${Date.now()}`,
      volunteerId: activeVolunteer.id,
      volunteerName: activeVolunteer.name,
      registrationNumber: activeVolunteer.registrationNumber,
      poskoId: selectedPosko.id,
      poskoCode: selectedPosko.code,
      poskoName: selectedPosko.name,
      campaignId: selectedPosko.campaignId,
      shiftLabel: selectedPosko.activeShiftLabel,
      dateIso: formatIsoDate(now),
      checkInTime: formatWibTime(now),
      checkInIso: now.toISOString(),
      durationMinutes: 0,
      serviceHours: 0,
      verificationMethod: method,
      gpsCoords: gpsState
        ? {
            lat: gpsState.lat,
            lng: gpsState.lng,
            accuracyMeters: gpsState.accuracyMeters,
          }
        : null,
      distanceMeters: distanceToPosko,
      withinGeofence: method === 'qr_kiosk' ? true : isWithinGeofence,
      qrTokenVerified: isQrVerifiedForSelectedPosko ? selectedPosko.qrToken : '-',
      status: 'bertugas',
      activityNotes:
        notesInput.trim() ||
        `Bertugas di ${selectedPosko.name} pada ${selectedPosko.activeShiftLabel}.`,
      xpEarned: 0,
      xpClaimed: false,
      auditHash: `ATT-${Math.random().toString(16).slice(2, 10).toUpperCase()}`,
    };

    setRecords((prev) => [newRecord, ...prev]);
    setNotesInput('');
    setCheckoutNotesInput(newRecord.activityNotes);

    onNotifyAction?.(
      `Check-In Posko Berhasil (${selectedPosko.code})`,
      `${activeVolunteer.name} tercatat hadir di ${selectedPosko.name} via ${
        method === 'gps_qr' ? 'GPS + QR Code' : method === 'qr_kiosk' ? 'QR Kiosk' : 'GPS Lapangan'
      }.`
    );
  };

  const handleCheckOut = (record: PoskoAttendanceRecord) => {
    const now = new Date();
    const startMs = new Date(record.checkInIso).getTime();
    const elapsedMinutes = Math.max(1, Math.round((now.getTime() - startMs) / 60000));
    // Minimum credit 0.5 jam bakti sosial per completed shift session
    const serviceHours = Number(Math.max(0.5, elapsedMinutes / 60).toFixed(1));
    const checkpoint = POSKO_CHECKPOINTS.find((p) => p.id === record.poskoId);
    const rate = checkpoint?.xpPerHour || 35;
    const bonusDual = record.verificationMethod === 'gps_qr' ? 25 : 0;
    const xpEarned = Math.round(serviceHours * rate) + bonusDual;

    const updatedNote = checkoutNotesInput.trim() || record.activityNotes;

    setRecords((prev) =>
      prev.map((r) =>
        r.id === record.id
          ? {
              ...r,
              checkOutTime: formatWibTime(now),
              checkOutIso: now.toISOString(),
              durationMinutes: elapsedMinutes,
              serviceHours,
              status: 'selesai',
              activityNotes: updatedNote,
              xpEarned,
              xpClaimed: true,
            }
          : r
      )
    );

    setCheckoutNotesInput('');
    onAwardAttendanceXp?.(record.volunteerId, xpEarned, serviceHours, record.poskoName);
    onNotifyAction?.(
      `Check-Out & Rekap Jam Bakti (+${xpEarned} XP)`,
      `${record.volunteerName} menyelesaikan ${serviceHours} jam bakti sosial di ${record.poskoName}.`
    );
  };

  const handleCoordinatorVerify = (recordId: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, status: 'terverifikasi' } : r))
    );
    onNotifyAction?.(
      'Absensi Posko Diverifikasi Koordinator',
      'Catatan jam bakti sosial telah disahkan oleh koordinator posko lapangan.'
    );
  };

  const handleDownloadQrPoster = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR-Absensi-${selectedPosko.code}.png`;
    link.click();
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(buildPoskoQrPayload(selectedPosko));
      setCopiedPayload(true);
      window.setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  // Aggregated Metrics
  const stats = useMemo(() => {
    const completed = records.filter((r) => r.status !== 'bertugas');
    const ongoing = records.filter((r) => r.status === 'bertugas').length;
    const totalHours = completed.reduce((acc, r) => acc + r.serviceHours, 0);
    const totalXp = records.reduce((acc, r) => acc + r.xpEarned, 0);
    const dualVerified = records.filter(
      (r) => r.verificationMethod === 'gps_qr' && r.withinGeofence
    ).length;
    const verificationRate =
      records.length > 0 ? Math.round((dualVerified / records.length) * 100) : 100;

    return {
      totalHours: Number(totalHours.toFixed(1)),
      totalSessions: records.length,
      ongoing,
      totalXp,
      verificationRate,
    };
  }, [records]);

  // Filtered Attendance Log
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filterPoskoId !== 'all' && r.poskoId !== filterPoskoId) return false;
      if (filterStatus !== 'all' && r.status !== filterStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.volunteerName} ${r.poskoName} ${r.poskoCode} ${r.activityNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, filterPoskoId, filterStatus, searchQuery]);

  // Aggregated Recap per Volunteer
  const volunteerRecap = useMemo(() => {
    const map = new Map<
      string,
      {
        volunteerId: string;
        volunteerName: string;
        registrationNumber: string;
        sessionsCount: number;
        totalHours: number;
        totalXp: number;
        gpsQrCount: number;
        isCurrentlyOnDuty: boolean;
        lastPoskoName: string;
      }
    >();

    records.forEach((r) => {
      const existing = map.get(r.volunteerId);
      if (!existing) {
        map.set(r.volunteerId, {
          volunteerId: r.volunteerId,
          volunteerName: r.volunteerName,
          registrationNumber: r.registrationNumber,
          sessionsCount: 1,
          totalHours: r.serviceHours,
          totalXp: r.xpEarned,
          gpsQrCount: r.verificationMethod === 'gps_qr' ? 1 : 0,
          isCurrentlyOnDuty: r.status === 'bertugas',
          lastPoskoName: r.poskoName,
        });
      } else {
        existing.sessionsCount += 1;
        existing.totalHours = Number((existing.totalHours + r.serviceHours).toFixed(1));
        existing.totalXp += r.xpEarned;
        if (r.verificationMethod === 'gps_qr') existing.gpsQrCount += 1;
        if (r.status === 'bertugas') existing.isCurrentlyOnDuty = true;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalHours - a.totalHours);
  }, [records]);

  const maxVolunteerHours = useMemo(
    () => Math.max(1, ...volunteerRecap.map((v) => v.totalHours)),
    [volunteerRecap]
  );

  // Export CSV
  const handleExportCsv = () => {
    const headers = [
      'ID Absensi',
      'Nama Relawan',
      'No Registrasi',
      'Kode Posko',
      'Nama Posko',
      'Tanggal',
      'Check-In',
      'Check-Out',
      'Jam Bakti',
      'Metode Verifikasi',
      'Jarak GPS (m)',
      'Status',
      'XP',
      'Hash Audit',
    ];
    const rows = filteredRecords.map((r) => [
      r.id,
      `"${r.volunteerName.replace(/"/g, '""')}"`,
      r.registrationNumber,
      r.poskoCode,
      `"${r.poskoName.replace(/"/g, '""')}"`,
      r.dateIso,
      r.checkInTime,
      r.checkOutTime || '-',
      r.serviceHours.toString(),
      r.verificationMethod.toUpperCase(),
      r.distanceMeters !== null ? String(r.distanceMeters) : '-',
      r.status.toUpperCase(),
      String(r.xpEarned),
      r.auditHash,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekap-Absensi-Relawan-${formatIsoDate(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Export PDF Rekapitulasi Kehadiran & Jam Bakti
  const handleExportPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFillColor(6, 78, 59);
    doc.rect(0, 0, 210, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('ISLAMICITY RELAWAN - REKAP ABSENSI POSKO LAPANGAN', 14, 15);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Laporan Kehadiran Geolokasi GPS & QR-Code | Dicetak: ${new Date().toLocaleString('id-ID')}`,
      14,
      23
    );

    doc.setTextColor(28, 25, 23);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Ringkasan: ${stats.totalSessions} Sesi Kehadiran | Total ${stats.totalHours} Jam Bakti Sosial | Validasi GPS+QR: ${stats.verificationRate}%`,
      14,
      42
    );

    let y = 52;
    doc.setFillColor(245, 245, 244);
    doc.rect(14, y - 5, 182, 8, 'F');
    doc.setFontSize(8.5);
    doc.text('Relawan', 16, y);
    doc.text('Posko', 62, y);
    doc.text('Waktu', 118, y);
    doc.text('Jam Bakti', 152, y);
    doc.text('Status', 174, y);
    y += 7;

    doc.setFont('helvetica', 'normal');
    filteredRecords.slice(0, 24).forEach((rec) => {
      if (y > 272) {
        doc.addPage();
        y = 20;
      }
      doc.text(rec.volunteerName.slice(0, 24), 16, y);
      doc.text(`${rec.poskoCode} (${rec.distanceMeters !== null ? `${rec.distanceMeters}m` : 'QR'})`, 62, y);
      doc.text(`${rec.dateIso} ${rec.checkInTime.replace(' WIB', '')}`, 118, y);
      doc.text(`${rec.serviceHours.toFixed(1)} jam`, 152, y);
      doc.text(rec.status.toUpperCase(), 174, y);
      y += 6.5;
    });

    doc.save(`Rekap-Absensi-Posko-${formatIsoDate(new Date())}.pdf`);
    onNotifyAction?.(
      'PDF Rekap Absensi Terunduh',
      'Dokumen rekapitulasi kehadiran dan jam bakti sosial berhasil diekspor.'
    );
  };

  // Elapsed seconds for active shift
  const activeShiftElapsedSeconds = activeShiftRecord
    ? Math.max(0, Math.floor((nowTick - new Date(activeShiftRecord.checkInIso).getTime()) / 1000))
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-900 text-white rounded-2xl border border-emerald-800/50 p-6 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-900/70 border border-emerald-700/60 px-3 py-1 rounded-full">
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span>Verifikasi Kehadiran Posko · Geolokasi GPS & QR-Code</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Absensi Relawan Posko Lapangan
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Catat check-in dan check-out kehadiran di titik posko secara akurat dengan validasi radius GPS dan pemindaian QR Kiosk posko untuk rekap jam bakti sosial terverifikasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onNavigateToFieldTasks && (
              <button
                type="button"
                onClick={onNavigateToFieldTasks}
                className="px-4 py-2.5 rounded-xl bg-stone-800/90 hover:bg-stone-700 text-stone-100 border border-stone-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ClipboardList className="w-4 h-4 text-emerald-400" />
                <span>Checklist Tugas Posko</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportPdf}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-extrabold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Unduh Rekap PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Total Jam Bakti Sosial</span>
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {stats.totalHours.toFixed(1)} Jam
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
            Dari {stats.totalSessions} sesi kehadiran tercatat
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Relawan Sedang Bertugas</span>
            <Radio className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {stats.ongoing} Relawan
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            {stats.ongoing > 0 ? 'Shift lapangan aktif berjalan' : 'Semua shift telah check-out'}
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Validasi Ganda GPS + QR</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {stats.verificationRate}%
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            Kehadiran berada dalam radius geofence
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Poin XP Bakti Tersalurkan</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            +{stats.totalXp.toLocaleString('id-ID')} XP
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            Otomatis sinkron ke profil relawan
          </div>
        </div>
      </div>

      {/* Main Terminal & QR Kiosk Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Check-In / Check-Out Terminal */}
        <div className="lg:col-span-7 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                Terminal Check-In / Check-Out Relawan
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Pilih identitas relawan, titik posko tujuan, lalu verifikasi GPS dan/atau QR posko.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 tabular-nums">
              {selectedPosko.code}
            </span>
          </div>

          {/* Selectors: Volunteer + Posko */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Identitas Relawan Bertugas
              </label>
              <select
                value={activeVolunteer.id}
                onChange={(e) => setSelectedVolunteerId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.registrationNumber})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Pilih Posko Lapangan
              </label>
              <select
                value={selectedPosko.id}
                onChange={(e) => {
                  setSelectedPoskoId(e.target.value);
                  setVerifiedQrPoskoId(null);
                  setQrFeedback('');
                }}
                disabled={Boolean(activeShiftRecord)}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                {POSKO_CHECKPOINTS.map((posko) => (
                  <option key={posko.id} value={posko.id}>
                    {posko.code} — {posko.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Posko Info Strip */}
          <div className="rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-800 p-3.5 text-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-stone-900 dark:text-stone-100">
                {selectedPosko.name}
              </span>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                {selectedPosko.activeShiftLabel}
              </span>
            </div>
            <div className="text-stone-600 dark:text-stone-300">
              {selectedPosko.address} · Koordinator: <strong>{selectedPosko.coordinatorName}</strong>
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
              Titik Jangkar GPS: {selectedPosko.lat.toFixed(4)}, {selectedPosko.lng.toFixed(4)} · Radius Geofence: {selectedPosko.radiusMeters} meter
            </div>
          </div>

          {/* Active Shift Panel OR Check-In Verification Flow */}
          {activeShiftRecord ? (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                    Shift Sedang Berlangsung
                  </div>
                  <h3 className="text-base font-extrabold text-stone-900 dark:text-stone-100 mt-0.5">
                    {activeShiftRecord.poskoName}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5 tabular-nums">
                    Check-In pada {activeShiftRecord.checkInTime} · Hash Audit: {activeShiftRecord.auditHash}
                  </p>
                </div>

                <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-stone-900 border border-emerald-200 dark:border-emerald-800 text-center shrink-0">
                  <div className="text-[10px] font-semibold text-stone-500 dark:text-stone-400 uppercase">
                    Durasi Berjalan
                  </div>
                  <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatDurationClock(activeShiftElapsedSeconds)}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Catatan Tugas & Laporan Singkat Sebelum Check-Out
                </label>
                <textarea
                  rows={2}
                  value={checkoutNotesInput}
                  onChange={(e) => setCheckoutNotesInput(e.target.value)}
                  placeholder="Contoh: Distribusi 250 paket sembako dusun 02 berjalan tertib..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="button"
                onClick={() => handleCheckOut(activeShiftRecord)}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Check-Out Posko & Hitung Jam Bakti Sosial</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Step 1: GPS Geolocation Verification */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      1. Verifikasi Geolokasi GPS Lapangan
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDetectDeviceGps}
                      disabled={isDetectingGps}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{isDetectingGps ? 'Mendeteksi GPS...' : 'Deteksi GPS Perangkat'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSimulatePoskoGps}
                      className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Simulasi Titik Posko
                    </button>
                  </div>
                </div>

                {gpsError && (
                  <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{gpsError}</span>
                  </div>
                )}

                {gpsState ? (
                  <div
                    className={`rounded-lg px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 border ${
                      isWithinGeofence
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    <div className="space-y-0.5 tabular-nums">
                      <div className="font-bold">
                        {isWithinGeofence
                          ? `Dalam Radius Posko (${distanceToPosko} m dari titik jangkar)`
                          : `Di Luar Radius Posko (${distanceToPosko} m · batas ${selectedPosko.radiusMeters} m)`}
                      </div>
                      <div className="text-[11px] opacity-85">
                        Koordinat: {gpsState.lat}, {gpsState.lng} · Akurasi ±{gpsState.accuracyMeters} m · {gpsState.sourceLabel} ({gpsState.capturedAt})
                      </div>
                    </div>
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 ${
                        isWithinGeofence ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                      }`}
                    />
                  </div>
                ) : (
                  <div className="text-[11px] text-stone-500 dark:text-stone-400">
                    Belum ada titik GPS terdeteksi. Klik tombol deteksi GPS atau simulasi titik lapangan untuk mengukur jarak ke posko.
                  </div>
                )}
              </div>

              {/* Step 2: QR Code Verification */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      2. Pindai QR-Code Posko Lapangan
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => (isCameraOpen ? stopCamera() : setIsCameraOpen(true))}
                      className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {isCameraOpen ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                      <span>{isCameraOpen ? 'Tutup Kamera' : 'Buka Kamera QR'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleQuickScanSelectedPoskoQr}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Scan Cepat QR {selectedPosko.code}
                    </button>
                  </div>
                </div>

                {isCameraOpen && (
                  <div className="rounded-xl overflow-hidden bg-stone-950 border border-stone-800 relative">
                    <video ref={videoRef} className="w-full max-h-52 object-cover" muted playsInline />
                    <div className="px-3 py-1.5 text-[11px] text-stone-300 bg-stone-900/90">
                      Arahkan kamera ke Poster QR-Code di papan pengumuman Posko.
                    </div>
                  </div>
                )}

                {cameraError && (
                  <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                    {cameraError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={qrInputToken}
                    onChange={(e) => setQrInputToken(e.target.value)}
                    placeholder={`Masukkan token QR posko (contoh: ${selectedPosko.qrToken})`}
                    className="flex-1 px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleVerifyQrInput()}
                    className="px-4 py-2 rounded-lg bg-stone-900 dark:bg-emerald-700 hover:bg-stone-800 dark:hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Verifikasi Token QR
                  </button>
                </div>

                {qrFeedback && (
                  <div
                    className={`text-xs rounded-lg px-3 py-2 flex items-center gap-2 ${
                      isQrVerifiedForSelectedPosko
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{qrFeedback}</span>
                  </div>
                )}
              </div>

              {/* Optional Check-in notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Rencana Tugas Shift Ini (Opsional)
                </label>
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Contoh: Jaga logistik dapur berkah & dokumentasi penerimaan warga..."
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="button"
                onClick={handleCheckIn}
                disabled={!gpsState && !isQrVerifiedForSelectedPosko}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-300 dark:disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {gpsState && isQrVerifiedForSelectedPosko
                    ? 'Check-In Hadir (Validasi Ganda GPS + QR)'
                    : isQrVerifiedForSelectedPosko
                      ? 'Check-In Hadir (Terverifikasi QR Posko)'
                      : gpsState
                        ? 'Check-In Hadir (Terverifikasi GPS)'
                        : 'Verifikasi GPS atau QR Terlebih Dahulu'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Posko QR Kiosk Generator Card */}
        <div className="lg:col-span-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-stone-100 dark:border-stone-800 pb-4">
            <div>
              <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                Kiosk QR-Code Koordinator
              </div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                Poster QR Absensi Posko
              </h2>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 tabular-nums">
              +{selectedPosko.xpPerHour} XP/Jam
            </span>
          </div>

          <div className="bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 flex flex-col items-center text-center space-y-3">
            {qrDataUrl ? (
              <div className="p-3 bg-white rounded-2xl border border-stone-200 shadow-xs">
                <img
                  src={qrDataUrl}
                  alt={`QR Absensi ${selectedPosko.name}`}
                  className="w-44 h-44 object-contain"
                />
              </div>
            ) : (
              <div className="w-44 h-44 rounded-2xl bg-stone-200 dark:bg-stone-700 flex items-center justify-center text-xs text-stone-500">
                Membuat QR...
              </div>
            )}

            <div className="space-y-1">
              <div className="text-xs font-extrabold text-stone-900 dark:text-stone-100">
                {selectedPosko.name}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400">
                Token Posko: <strong className="text-emerald-700 dark:text-emerald-400">{selectedPosko.qrToken}</strong>
              </div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400">
                Koordinator: {selectedPosko.coordinatorName}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 w-full">
              <button
                type="button"
                onClick={handleDownloadQrPoster}
                className="flex-1 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh QR (PNG)</span>
              </button>
              <button
                type="button"
                onClick={handleCopyPayload}
                className="px-3 py-2 rounded-xl bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedPayload ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Payload</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed bg-stone-50 dark:bg-stone-800/40 rounded-xl p-3 border border-stone-200/80 dark:border-stone-800">
            Cetak atau tampilkan QR Code ini pada meja registrasi posko. Relawan yang memindai QR dalam radius geofence{' '}
            <strong className="text-stone-700 dark:text-stone-200">{selectedPosko.radiusMeters}m</strong> memperoleh status validasi ganda (GPS + QR) dan bonus +25 XP per shift.
          </div>
        </div>
      </div>

      {/* Bottom: Rekapitulasi Kehadiran & Jam Bakti Sosial */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-100 dark:border-stone-800 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              Rekapitulasi Kehadiran & Jam Bakti Sosial
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Pantau akumulasi jam bakti per relawan, log check-in/out lapangan, dan ekspor berita acara absensi posko.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-stone-100 dark:bg-stone-800 p-1 rounded-xl border border-stone-200 dark:border-stone-700 text-xs">
              <button
                type="button"
                onClick={() => setRecapTab('riwayat')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  recapTab === 'riwayat'
                    ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-2xs'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                Log Absensi ({filteredRecords.length})
              </button>
              <button
                type="button"
                onClick={() => setRecapTab('relawan')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  recapTab === 'relawan'
                    ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-2xs'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                Rekap per Relawan ({volunteerRecap.length})
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        {recapTab === 'relawan' ? (
          <div className="space-y-3">
            {volunteerRecap.map((item) => {
              const barPct = Math.max(8, Math.round((item.totalHours / maxVolunteerHours) * 100));
              return (
                <div
                  key={item.volunteerId}
                  className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="font-bold text-sm text-stone-900 dark:text-stone-100">
                        {item.volunteerName}
                      </span>
                      <span className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                        {item.registrationNumber}
                      </span>
                      {item.isCurrentlyOnDuty && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                          Sedang Bertugas
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                      Posko terbaru: {item.lastPoskoName} · {item.gpsQrCount}x verifikasi GPS + QR
                    </div>
                    <div className="w-full max-w-md h-2 rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden mt-1.5">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0 tabular-nums text-right">
                    <div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400">Kehadiran</div>
                      <div className="font-bold text-sm text-stone-900 dark:text-stone-100">
                        {item.sessionsCount} Shift
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400">Jam Bakti</div>
                      <div className="font-extrabold text-sm text-emerald-700 dark:text-emerald-400">
                        {item.totalHours.toFixed(1)} Jam
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400">Total XP</div>
                      <div className="font-bold text-sm text-amber-600 dark:text-amber-400">
                        +{item.totalXp} XP
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama relawan, posko, catatan..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <select
                value={filterPoskoId}
                onChange={(e) => setFilterPoskoId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="all">Semua Posko Lapangan</option>
                {POSKO_CHECKPOINTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.city}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="all">Semua Status Kehadiran</option>
                <option value="bertugas">Sedang Bertugas</option>
                <option value="selesai">Selesai Shift</option>
                <option value="terverifikasi">Terverifikasi Koordinator</option>
              </select>
            </div>

            {/* Attendance Records List */}
            {filteredRecords.length === 0 ? (
              <div className="text-center py-10 text-xs text-stone-500 dark:text-stone-400">
                Belum ada catatan absensi yang sesuai filter pencarian.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRecords.map((rec) => {
                  const methodLabel =
                    rec.verificationMethod === 'gps_qr'
                      ? 'GPS + QR Code'
                      : rec.verificationMethod === 'qr_kiosk'
                        ? 'QR Kiosk'
                        : 'GPS Lapangan';

                  return (
                    <div
                      key={rec.id}
                      className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-stone-900 dark:text-stone-100">
                            {rec.volunteerName}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 tabular-nums">
                            {rec.poskoCode}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              rec.status === 'terverifikasi'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : rec.status === 'bertugas'
                                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                  : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                            }`}
                          >
                            {rec.status === 'terverifikasi'
                              ? 'Terverifikasi Koordinator'
                              : rec.status === 'bertugas'
                                ? 'Sedang Bertugas'
                                : 'Selesai Shift'}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                            {methodLabel}
                            {rec.distanceMeters !== null ? ` · ${rec.distanceMeters} m` : ''}
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                          {rec.poskoName}
                        </div>

                        <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                          {rec.activityNotes}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500 dark:text-stone-400 tabular-nums pt-0.5">
                          <span>Tanggal: {rec.dateIso}</span>
                          <span>Masuk: {rec.checkInTime}</span>
                          <span>Keluar: {rec.checkOutTime || 'Belum Check-Out'}</span>
                          <span>Audit: {rec.auditHash}</span>
                        </div>
                      </div>

                      <div className="flex sm:flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0">
                        <div className="text-left lg:text-right tabular-nums">
                          <div className="text-base font-extrabold text-stone-900 dark:text-stone-100">
                            {rec.status === 'bertugas'
                              ? 'Aktif'
                              : `${rec.serviceHours.toFixed(1)} Jam`}
                          </div>
                          {rec.xpEarned > 0 && (
                            <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                              +{rec.xpEarned} XP
                            </div>
                          )}
                        </div>

                        {rec.status === 'bertugas' && (
                          <button
                            type="button"
                            onClick={() => handleCheckOut(rec)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Check-Out</span>
                          </button>
                        )}

                        {rec.status === 'selesai' && (
                          <button
                            type="button"
                            onClick={() => handleCoordinatorVerify(rec.id)}
                            className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Sahkan Koordinator</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
