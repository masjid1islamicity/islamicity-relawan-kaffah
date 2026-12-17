import { PoskoAttendanceRecord, PoskoCheckpoint } from '../types';

export const POSKO_CHECKPOINTS: PoskoCheckpoint[] = [
  {
    id: 'posko-jbarokah',
    code: 'PSK-JKT-06',
    name: 'Posko Dapur Jum’at Barokah Masjid Agung',
    campaignId: 'camp-6',
    campaignTitle: 'Program Jum’at Barokah: Sedekah Makanan Sehat & Sembako Dhuafa',
    city: 'Jakarta Selatan',
    address: 'Pelataran Masjid Agung Al-Barkah, Kebayoran Baru, Jakarta Selatan',
    lat: -6.2356,
    lng: 106.7995,
    radiusMeters: 300,
    coordinatorName: 'H. Syarif Hidayatullah',
    activeShiftLabel: 'Shift Pagi–Siang · 08:30–13:30 WIB',
    qrToken: 'ISL-JBAROKAH-2026',
    xpPerHour: 35,
  },
  {
    id: 'posko-sumbar',
    code: 'PSK-SB-01',
    name: 'Posko Utama Siaga Banjir Pesisir Selatan',
    campaignId: 'camp-1',
    campaignTitle: 'Dapur Ummat & Logistik Siaga Banjir & Longsor Sumatera',
    city: 'Kab. Pesisir Selatan',
    address: 'Nagari Barung-Barung Balantai, Kec. Koto XI Tarusan, Sumbar',
    lat: -1.3412,
    lng: 100.5823,
    radiusMeters: 500,
    coordinatorName: 'Komandan Ir. Wahyu',
    activeShiftLabel: 'Shift Siaga I · 07:00–14:00 WIB',
    qrToken: 'ISL-SUMBAR-01',
    xpPerHour: 45,
  },
  {
    id: 'posko-wakaf-diy',
    code: 'PSK-DIY-03',
    name: 'Posko Wakaf Sumur Bor Desa Tepus',
    campaignId: 'camp-3',
    campaignTitle: 'Wakaf Sumur Bor & Instalasi Air Bersih Desa Kekeringan',
    city: 'Gunungkidul, D.I. Yogyakarta',
    address: 'Dusun Blekonang, Kalurahan Tepus, Gunungkidul',
    lat: -8.1294,
    lng: 110.6381,
    radiusMeters: 350,
    coordinatorName: 'Bpk. Suryanto (RW 04)',
    activeShiftLabel: 'Shift Teknis · 07:30–12:30 WIB',
    qrToken: 'ISL-WAKAF-DIY',
    xpPerHour: 40,
  },
  {
    id: 'posko-medis-cjr',
    code: 'PSK-CJR-04',
    name: 'Posko Ambulans & Klinik Keliling Cidaun',
    campaignId: 'camp-4',
    campaignTitle: 'Layanan Ambulans & Pengobatan Gratis Dhuafa Terpencil',
    city: 'Cianjur Selatan',
    address: 'Posko Kesehatan Dusun Cisela, Kec. Cidaun, Cianjur',
    lat: -7.4983,
    lng: 107.1352,
    radiusMeters: 400,
    coordinatorName: 'Ust. Agus Salim',
    activeShiftLabel: 'Shift Medis Siang · 12:30–17:30 WIB',
    qrToken: 'ISL-MEDIS-CJR',
    xpPerHour: 45,
  },
  {
    id: 'posko-tahfidz-lkb',
    code: 'PSK-LKB-02',
    name: 'Posko Pendampingan Santri Yatim Lebak',
    campaignId: 'camp-2',
    campaignTitle: 'Beasiswa Santri Yatim Dhuafa Penghafal Al-Qur’an 30 Juz',
    city: 'Lebak, Banten',
    address: 'Pesantren Tahfidz Pelosok, Kec. Sobang, Kab. Lebak',
    lat: -6.5844,
    lng: 106.3315,
    radiusMeters: 300,
    coordinatorName: 'Ustadz Salman Al-Farisi',
    activeShiftLabel: 'Shift Edukasi · 08:00–13:00 WIB',
    qrToken: 'ISL-TAHFIDZ-02',
    xpPerHour: 35,
  },
];

export function calculateHaversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function buildPoskoQrPayload(posko: PoskoCheckpoint): string {
  return `ISLAMICITY|${posko.code}|${posko.qrToken}|${posko.id}`;
}

export function parsePoskoQrInput(rawInput: string, checkpoints: PoskoCheckpoint[]): PoskoCheckpoint | null {
  const trimmed = rawInput.trim().toUpperCase();
  if (!trimmed) return null;

  if (trimmed.startsWith('ISLAMICITY|')) {
    const parts = trimmed.split('|');
    const codeOrToken = parts[1] || '';
    const token = parts[2] || '';
    const id = parts[3] || '';
    const matched = checkpoints.find(
      (p) =>
        p.code.toUpperCase() === codeOrToken ||
        p.qrToken.toUpperCase() === token ||
        p.id.toUpperCase() === id
    );
    if (matched) return matched;
  }

  return (
    checkpoints.find(
      (p) =>
        p.qrToken.toUpperCase() === trimmed ||
        p.code.toUpperCase() === trimmed ||
        p.id.toUpperCase() === trimmed
    ) || null
  );
}

export function createInitialAttendanceRecords(today: Date): PoskoAttendanceRecord[] {
  const isoToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  const yest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const isoYesterday = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(
    yest.getDate()
  ).padStart(2, '0')}`;
  const twoDaysAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2);
  const isoTwoDaysAgo = `${twoDaysAgo.getFullYear()}-${String(twoDaysAgo.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(twoDaysAgo.getDate()).padStart(2, '0')}`;

  return [
    {
      id: 'att-101',
      volunteerId: 'vol-1',
      volunteerName: 'Ahmad Fauzi, S.Kep',
      registrationNumber: 'IR-REL-2026-08819',
      poskoId: 'posko-jbarokah',
      poskoCode: 'PSK-JKT-06',
      poskoName: 'Posko Dapur Jum’at Barokah Masjid Agung',
      campaignId: 'camp-6',
      shiftLabel: 'Shift Pagi–Siang · 08:30–13:30 WIB',
      dateIso: isoYesterday,
      checkInTime: '08:27 WIB',
      checkInIso: `${isoYesterday}T08:27:00`,
      checkOutTime: '13:35 WIB',
      checkOutIso: `${isoYesterday}T13:35:00`,
      durationMinutes: 308,
      serviceHours: 5.1,
      verificationMethod: 'gps_qr',
      gpsCoords: { lat: -6.2358, lng: 106.7993, accuracyMeters: 14 },
      distanceMeters: 31,
      withinGeofence: true,
      qrTokenVerified: 'ISL-JBAROKAH-2026',
      status: 'terverifikasi',
      activityNotes: 'Koordinasi penerimaan 1.500 boks nasi sehat, verifikasi sertifikat halal katering, dan distribusi tertib pasca Jum’atan.',
      xpEarned: 178,
      xpClaimed: true,
      auditHash: 'ATT-9F2A18C4',
    },
    {
      id: 'att-102',
      volunteerId: 'vol-3',
      volunteerName: 'dr. Hilman Syarif, Sp.EM',
      registrationNumber: 'IR-REL-2026-07731',
      poskoId: 'posko-medis-cjr',
      poskoCode: 'PSK-CJR-04',
      poskoName: 'Posko Ambulans & Klinik Keliling Cidaun',
      campaignId: 'camp-4',
      shiftLabel: 'Shift Medis Siang · 12:30–17:30 WIB',
      dateIso: isoYesterday,
      checkInTime: '12:22 WIB',
      checkInIso: `${isoYesterday}T12:22:00`,
      checkOutTime: '17:40 WIB',
      checkOutIso: `${isoYesterday}T17:40:00`,
      durationMinutes: 318,
      serviceHours: 5.3,
      verificationMethod: 'gps_qr',
      gpsCoords: { lat: -7.4985, lng: 107.1355, accuracyMeters: 18 },
      distanceMeters: 40,
      withinGeofence: true,
      qrTokenVerified: 'ISL-MEDIS-CJR',
      status: 'terverifikasi',
      activityNotes: 'Pemeriksaan kesehatan 68 warga lansia dan evakuasi 2 pasien rujukan menuju RSUD setempat.',
      xpEarned: 238,
      xpClaimed: true,
      auditHash: 'ATT-4B8E72D1',
    },
    {
      id: 'att-103',
      volunteerId: 'vol-4',
      volunteerName: 'Ir. Wahyu Hidayat',
      registrationNumber: 'IR-REL-2026-06512',
      poskoId: 'posko-wakaf-diy',
      poskoCode: 'PSK-DIY-03',
      poskoName: 'Posko Wakaf Sumur Bor Desa Tepus',
      campaignId: 'camp-3',
      shiftLabel: 'Shift Teknis · 07:30–12:30 WIB',
      dateIso: isoTwoDaysAgo,
      checkInTime: '07:25 WIB',
      checkInIso: `${isoTwoDaysAgo}T07:25:00`,
      checkOutTime: '12:45 WIB',
      checkOutIso: `${isoTwoDaysAgo}T12:45:00`,
      durationMinutes: 320,
      serviceHours: 5.3,
      verificationMethod: 'gps_qr',
      gpsCoords: { lat: -8.1292, lng: 110.6383, accuracyMeters: 11 },
      distanceMeters: 31,
      withinGeofence: true,
      qrTokenVerified: 'ISL-WAKAF-DIY',
      status: 'terverifikasi',
      activityNotes: 'Kalibrasi pompa submersible tenaga surya dan uji kualitas pH air komunal 3 dusun.',
      xpEarned: 212,
      xpClaimed: true,
      auditHash: 'ATT-7C1D45E9',
    },
    {
      id: 'att-104',
      volunteerId: 'vol-6',
      volunteerName: 'Fatimah Zahra, S.Farm, Apt',
      registrationNumber: 'IR-REL-2026-09452',
      poskoId: 'posko-sumbar',
      poskoCode: 'PSK-SB-01',
      poskoName: 'Posko Utama Siaga Banjir Pesisir Selatan',
      campaignId: 'camp-1',
      shiftLabel: 'Shift Siaga I · 07:00–14:00 WIB',
      dateIso: isoToday,
      checkInTime: '07:12 WIB',
      checkInIso: `${isoToday}T07:12:00`,
      checkOutTime: '11:42 WIB',
      checkOutIso: `${isoToday}T11:42:00`,
      durationMinutes: 270,
      serviceHours: 4.5,
      verificationMethod: 'gps_qr',
      gpsCoords: { lat: -1.3414, lng: 100.5821, accuracyMeters: 16 },
      distanceMeters: 31,
      withinGeofence: true,
      qrTokenVerified: 'ISL-SUMBAR-01',
      status: 'selesai',
      activityNotes: 'Penataan stok obat darurat dan pembagian 90 paket vitamin balita serta ibu hamil di posko utama.',
      xpEarned: 202,
      xpClaimed: true,
      auditHash: 'ATT-3E6A90F2',
    },
    {
      id: 'att-105',
      volunteerId: 'vol-2',
      volunteerName: 'Siti Nur Aisyah, S.Pd',
      registrationNumber: 'IR-REL-2026-09024',
      poskoId: 'posko-tahfidz-lkb',
      poskoCode: 'PSK-LKB-02',
      poskoName: 'Posko Pendampingan Santri Yatim Lebak',
      campaignId: 'camp-2',
      shiftLabel: 'Shift Edukasi · 08:00–13:00 WIB',
      dateIso: isoTwoDaysAgo,
      checkInTime: '07:54 WIB',
      checkInIso: `${isoTwoDaysAgo}T07:54:00`,
      checkOutTime: '12:54 WIB',
      checkOutIso: `${isoTwoDaysAgo}T12:54:00`,
      durationMinutes: 300,
      serviceHours: 5.0,
      verificationMethod: 'qr_kiosk',
      gpsCoords: null,
      distanceMeters: null,
      withinGeofence: true,
      qrTokenVerified: 'ISL-TAHFIDZ-02',
      status: 'terverifikasi',
      activityNotes: 'Pendampingan setoran hafalan juz 28-30 dan distribusi 40 paket kitab tulis santri yatim.',
      xpEarned: 175,
      xpClaimed: true,
      auditHash: 'ATT-6D0B21A7',
    },
  ];
}
