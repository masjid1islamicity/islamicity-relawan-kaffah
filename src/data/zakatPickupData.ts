import { ZakatPickupRequest } from '../types';
import { POSKO_CHECKPOINTS, calculateHaversineMeters } from './poskoAttendanceData';

export const PICKUP_TIME_SLOTS = [
  'Pagi (08:00–11:30 WIB)',
  'Siang (13:00–15:30 WIB)',
  'Sore (16:00–18:00 WIB)',
];

export const COURIER_VEHICLES = [
  'Motor Amanah Posko',
  'Mobil Box Logistik Zakat',
  'Sepeda Motor Cepat Relawan',
];

export const PRESET_MUZAKKI_AREAS = [
  { label: 'Kebayoran Baru, Jaksel', lat: -6.2442, lng: 106.7985 },
  { label: 'Tebet Barat, Jaksel', lat: -6.2389, lng: 106.8492 },
  { label: 'Kemang Timur, Jaksel', lat: -6.2655, lng: 106.8191 },
  { label: 'Cipete / Pondok Indah, Jaksel', lat: -6.2782, lng: 106.7955 },
  { label: 'Menteng, Jakarta Pusat', lat: -6.1972, lng: 106.8355 },
  { label: 'Depok / Beji', lat: -6.3745, lng: 106.8261 },
];

export function findNearestPosko(lat: number, lng: number) {
  let nearest = POSKO_CHECKPOINTS[0];
  let minMeters = calculateHaversineMeters(lat, lng, nearest.lat, nearest.lng);

  POSKO_CHECKPOINTS.forEach((posko) => {
    const dist = calculateHaversineMeters(lat, lng, posko.lat, posko.lng);
    if (dist < minMeters) {
      minMeters = dist;
      nearest = posko;
    }
  });

  return {
    posko: nearest,
    distanceKm: Number((minMeters / 1000).toFixed(1)),
  };
}

export function createInitialPickupRequests(today: Date): ZakatPickupRequest[] {
  const isoToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const isoTomorrow = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(tomorrow.getDate()).padStart(2, '0')}`;

  return [
    {
      id: 'pkp-101',
      bookingCode: 'JZP-2026-0841',
      muzakkiName: 'H. Abdullah Mansur & Keluarga',
      muzakkiPhone: '0812-8841-9022',
      address: 'Jl. Wijaya IX No. 18, Kel. Melawai, Kebayoran Baru',
      district: 'Kebayoran Baru, Jakarta Selatan',
      lat: -6.2468,
      lng: 106.8035,
      pickupDateIso: isoToday,
      timeSlot: 'Pagi (08:00–11:30 WIB)',
      donationType: 'zakat_maal',
      donationTypeLabel: 'Zakat Maal (Tunai / Transfer On-Site)',
      estimatedAmount: 7500000,
      physicalItemsDesc: 'Amplop Zakat Maal Resmi + Bukti Potong Pajak',
      campaignId: 'camp-5',
      campaignTitle: 'Zakat Maal Produktif Modal Usaha Gerobak Berkah Mandiri',
      poskoOriginId: 'posko-jbarokah',
      poskoOriginName: 'Posko Dapur Jum’at Barokah Masjid Agung',
      distanceFromPoskoKm: 1.3,
      assignedCourierId: 'vol-1',
      assignedCourierName: 'Ahmad Fauzi, S.Kep',
      courierVehicle: 'Motor Amanah Posko',
      status: 'menuju_lokasi',
      notes: 'Mohon membawa kuitansi resmi BAZNAS & bukti serah terima untuk arsip keluarga.',
      createdAt: 'Hari ini · 08:15 WIB',
    },
    {
      id: 'pkp-102',
      bookingCode: 'JZP-2026-0842',
      muzakkiName: 'Ibu Hj. Siti Aminah',
      muzakkiPhone: '0813-1904-5530',
      address: 'Jl. Tebet Barat Dalam IV No. 24',
      district: 'Tebet, Jakarta Selatan',
      lat: -6.2389,
      lng: 106.8492,
      pickupDateIso: isoToday,
      timeSlot: 'Siang (13:00–15:30 WIB)',
      donationType: 'infaq_sedekah',
      donationTypeLabel: 'Infaq & Paket Pangan Jum’at Barokah',
      estimatedAmount: 2500000,
      physicalItemsDesc: '50 kg Beras Premium + Infaq Operasional Dapur',
      campaignId: 'camp-6',
      campaignTitle: 'Program Jum’at Barokah: Sedekah Makanan Sehat & Sembako Dhuafa',
      poskoOriginId: 'posko-jbarokah',
      poskoOriginName: 'Posko Dapur Jum’at Barokah Masjid Agung',
      distanceFromPoskoKm: 5.5,
      status: 'menunggu_kurir',
      notes: 'Terdapat 2 karung beras 25 kg di garasi rumah, disarankan menggunakan mobil posko.',
      createdAt: 'Hari ini · 09:05 WIB',
    },
    {
      id: 'pkp-103',
      bookingCode: 'JZP-2026-0843',
      muzakkiName: 'dr. Hendrawan & Klinik Pratama Syifa',
      muzakkiPhone: '0811-9420-7712',
      address: 'Jl. Kemang Timur Raya No. 67',
      district: 'Kemang, Jakarta Selatan',
      lat: -6.2655,
      lng: 106.8191,
      pickupDateIso: isoToday,
      timeSlot: 'Siang (13:00–15:30 WIB)',
      donationType: 'wakaf',
      donationTypeLabel: 'Wakaf Tunai Sumur Bor & Air Bersih',
      estimatedAmount: 10000000,
      physicalItemsDesc: 'Wakaf Tunai & Obat P3K Tambahan untuk Posko',
      campaignId: 'camp-3',
      campaignTitle: 'Wakaf Sumur Bor & Instalasi Air Bersih Desa Kekeringan',
      poskoOriginId: 'posko-jbarokah',
      poskoOriginName: 'Posko Dapur Jum’at Barokah Masjid Agung',
      distanceFromPoskoKm: 4.0,
      assignedCourierId: 'vol-7',
      assignedCourierName: 'Muhammad Rizky Prasetyo',
      courierVehicle: 'Mobil Box Logistik Zakat',
      status: 'kurir_ditugaskan',
      notes: 'Siap dijemput di meja resepsionis klinik pukul 13:30 WIB.',
      createdAt: 'Hari ini · 09:30 WIB',
    },
    {
      id: 'pkp-104',
      bookingCode: 'JZP-2026-0844',
      muzakkiName: 'Bpk. Irwan Setiawan',
      muzakkiPhone: '0856-7731-2089',
      address: 'Jl. Metro Pondok Indah Blok UA No. 9',
      district: 'Pondok Indah, Jakarta Selatan',
      lat: -6.2782,
      lng: 106.7842,
      pickupDateIso: isoTomorrow,
      timeSlot: 'Pagi (08:00–11:30 WIB)',
      donationType: 'zakat_fitrah',
      donationTypeLabel: 'Zakat Fitrah & Fidyah Beras (6 Jiwa)',
      estimatedAmount: 950000,
      physicalItemsDesc: '21 kg Beras Fitrah & Fidyah Keluarga',
      campaignId: 'camp-2',
      campaignTitle: 'Beasiswa Santri Yatim Dhuafa Penghafal Al-Qur’an 30 Juz',
      poskoOriginId: 'posko-jbarokah',
      poskoOriginName: 'Posko Dapur Jum’at Barokah Masjid Agung',
      distanceFromPoskoKm: 5.0,
      status: 'menunggu_kurir',
      notes: 'Titip doa agar keluarga selalu diberi kesehatan dan keberkahan rezeki.',
      createdAt: 'Hari ini · 10:10 WIB',
    },
    {
      id: 'pkp-105',
      bookingCode: 'JZP-2026-0839',
      muzakkiName: 'Ibu Rahmawati Kusuma',
      muzakkiPhone: '0818-0922-4410',
      address: 'Jl. Teuku Umar No. 41, Gondangdia',
      district: 'Menteng, Jakarta Pusat',
      lat: -6.1972,
      lng: 106.8355,
      pickupDateIso: isoToday,
      timeSlot: 'Pagi (08:00–11:30 WIB)',
      donationType: 'zakat_maal',
      donationTypeLabel: 'Zakat Maal Perniagaan',
      estimatedAmount: 12000000,
      physicalItemsDesc: 'Verifikasi QRIS Syariah On-Site + Akad Zakat',
      campaignId: 'camp-1',
      campaignTitle: 'Dapur Ummat & Logistik Siaga Banjir & Longsor Sumatera',
      poskoOriginId: 'posko-jbarokah',
      poskoOriginName: 'Posko Dapur Jum’at Barokah Masjid Agung',
      distanceFromPoskoKm: 5.8,
      assignedCourierId: 'vol-9',
      assignedCourierName: 'Hendra Kurniawan, S.T.',
      courierVehicle: 'Mobil Box Logistik Zakat',
      status: 'selesai_disetorkan',
      receiptNumber: 'ZKT-JZP-20260839',
      notes: 'Telah diterima dengan akad sah dan disetorkan ke kas resmi tanggap bencana.',
      createdAt: 'Hari ini · 08:40 WIB',
    },
  ];
}
