import { FieldTaskCategory, VolunteerFieldTask } from '../types';

export interface ChecklistTemplate {
  id: string;
  name: string;
  category: FieldTaskCategory;
  categoryLabel: string;
  items: string[];
}

export const FIELD_CHECKLIST_TEMPLATES: ChecklistTemplate[] = [
  {
    id: 'tpl-jumat-barokah',
    name: 'SOP Dapur & Distribusi Jum’at Barokah',
    category: 'jumat_barokah',
    categoryLabel: 'Jum’at Barokah & Pangan',
    items: [
      'Verifikasi sertifikasi halal & higienitas dapur katering mitra',
      'Cek suhu, kesegaran, dan jumlah porsi nasi kotak siap santap',
      'Tempel label doa & informasi transparansi pada kemasan',
      'Koordinasi titik antrean tertib bersama DKM Masjid setempat',
      'Catat jumlah penerima manfaat (ojol, pekerja harian, dhuafa) & unggah foto GPS',
    ],
  },
  {
    id: 'tpl-bencana-logistik',
    name: 'SOP Logistik & Evakuasi Posko Bencana',
    category: 'logistik',
    categoryLabel: 'Logistik & Siaga Bencana',
    items: [
      'Inventarisasi stok beras, air minum, selimut, dan P3K di gudang posko',
      'Periksa kelayakan perahu karet, pelampung, dan alat komunikasi HT',
      'Prioritaskan paket kebutuhan balita, ibu hamil, dan lansia',
      'Catat berita acara serah terima barang ke koordinator dusun',
      'Kirim laporan stok akhir shift ke dasbor pelacakan real-time',
    ],
  },
  {
    id: 'tpl-medis-keliling',
    name: 'SOP Layanan Ambulans & Klinik Dhuafa',
    category: 'medis',
    categoryLabel: 'Kesehatan & Medis',
    items: [
      'Cek tekanan oksigen, tensimeter, glukometer, dan obat esensial ambulans',
      'Verifikasi kesiapan dokter/perawat jaga & rute dusun sasaran',
      'Lakukan triase dan pendataan pasien lansia/dhuafa secara santun',
      'Serahkan paket obat beserta edukasi dosis pemakaian kepada keluarga',
      'Sterilisasi kabin ambulans setelah layanan selesai',
    ],
  },
  {
    id: 'tpl-distribusi-umum',
    name: 'SOP Penyaluran & Audit Saksi Warga',
    category: 'pelaporan',
    categoryLabel: 'Audit & Pelaporan Lapangan',
    items: [
      'Kumpulkan kuitansi resmi pembelanjaan logistik dari pemasok',
      'Ambil foto geotag (koordinat GPS aktif) saat serah terima bantuan',
      'Minta tanda tangan & verifikasi minimal 2 tokoh warga / RT setempat',
      'Unggah bukti transaksi dan foto ke Ledger Pelacakan Real-time',
    ],
  },
];

export const INITIAL_FIELD_TASKS: VolunteerFieldTask[] = [
  {
    id: 'task-posko-1',
    title: 'Penyiapan & Distribusi 1.500 Paket Nasi Berkah Ba’da Jum’at',
    description:
      'Koordinasi penyaluran rutin Program Jum’at Barokah Islamicity di pelataran Masjid Agung Al-Barkah untuk jamaah dhuafa, petugas kebersihan, dan pengemudi ojek.',
    poskoName: 'Posko Dapur Berkah Masjid Agung Jakarta Selatan',
    campaignId: 'camp-6',
    category: 'jumat_barokah',
    categoryLabel: 'Jum’at Barokah & Pangan',
    shiftTime: 'Shift Pagi–Siang · 09:30–13:30 WIB',
    dueDate: 'Hari Ini',
    assigneeName: 'Ustadz Ahmad Fauzan, S.Pd.I',
    assigneeId: 'vol-1',
    coordinatorName: 'H. Syarif Hidayatullah (DKM)',
    priority: 'tinggi',
    status: 'berlangsung',
    xpReward: 180,
    xpClaimed: false,
    handoverNotes:
      'Truk katering gelombang pertama (800 boks) sudah tiba pukul 09:45 WIB. Gelombang kedua dijadwalkan tiba pukul 11:10 WIB sebelum khatib naik mimbar.',
    updatedAt: 'Baru diperbarui · 10 menit lalu',
    checklist: [
      {
        id: 'chk-101',
        label: 'Inspeksi higienitas & kelengkapan lauk 1.500 paket makanan sehat',
        completed: true,
        completedAt: '09:50 WIB',
        completedBy: 'Ahmad Fauzan',
      },
      {
        id: 'chk-102',
        label: 'Penataan meja distribusi & jalur antrean terpisah ikhwan/akhwat',
        completed: true,
        completedAt: '10:15 WIB',
        completedBy: 'Ahmad Fauzan',
      },
      {
        id: 'chk-103',
        label: 'Briefing etika sapa ramah & pemuliaan mustahik untuk 12 relawan shift',
        completed: true,
        completedAt: '10:35 WIB',
        completedBy: 'H. Syarif Hidayatullah',
      },
      {
        id: 'chk-104',
        label: 'Pembagian paket berkah kepada pekerja harian & jamaah ba’da Shalat Jum’at',
        completed: false,
      },
      {
        id: 'chk-105',
        label: 'Dokumentasi foto GPS & input berita acara penyerahan ke Ledger',
        completed: false,
      },
    ],
  },
  {
    id: 'task-posko-2',
    title: 'Distribusi Logistik Perahu Karet & Paket Balita Dusun Terisolir',
    description:
      'Pengiriman sembako darurat, air bersih kemasan, popok bayi, dan makanan siap santap ke 3 titik pengungsian di Kecamatan Batang Kapas.',
    poskoName: 'Posko Siaga Banjir Pesisir Selatan, Sumbar',
    campaignId: 'camp-1',
    category: 'logistik',
    categoryLabel: 'Logistik & Siaga Bencana',
    shiftTime: 'Shift Pagi · 07:00–13:00 WIB',
    dueDate: 'Hari Ini',
    assigneeName: 'Siti Aisyah Rahmawati, S.Kep',
    assigneeId: 'vol-2',
    coordinatorName: 'Komandan Posko Ir. Wahyu',
    priority: 'tinggi',
    status: 'berlangsung',
    xpReward: 220,
    xpClaimed: false,
    handoverNotes:
      'Debit air di sungai utama berangsur turun 20 cm, namun akses jalan darat ke Dusun Bukit Putus masih terputus sehingga tetap wajib memakai perahu karet.',
    updatedAt: 'Diperbarui · 25 menit lalu',
    checklist: [
      {
        id: 'chk-201',
        label: 'Pengecekan tekanan udara 2 perahu karet, dayung, & 16 life-jacket',
        completed: true,
        completedAt: '07:15 WIB',
        completedBy: 'Tim Evakuasi Posko',
      },
      {
        id: 'chk-202',
        label: 'Muat 180 paket sembako kedap air & 45 paket perlengkapan bayi/lansia',
        completed: true,
        completedAt: '07:45 WIB',
        completedBy: 'Siti Aisyah',
      },
      {
        id: 'chk-203',
        label: 'Serah terima logistik di Posko Dusun 02 beserta validasi Ketua RT',
        completed: false,
      },
      {
        id: 'chk-204',
        label: 'Pemeriksaan kesehatan cepat warga rentan di posko pengungsian',
        completed: false,
      },
    ],
  },
  {
    id: 'task-posko-3',
    title: 'Operasional Klinik Berjalan & Antar Rujukan Pasien Lansia',
    description:
      'Pemeriksaan tekanan darah, gula darah sewaktu, dan distribusi vitamin lansia untuk warga prasejahtera pesisir Cianjur Selatan.',
    poskoName: 'Posko Kesehatan Dusun Cisela, Cidaun',
    campaignId: 'camp-4',
    category: 'medis',
    categoryLabel: 'Kesehatan & Medis',
    shiftTime: 'Shift Siang · 13:00–17:30 WIB',
    dueDate: 'Hari Ini',
    assigneeName: 'dr. H. Rahmatullah & Tim Medis',
    assigneeId: 'vol-3',
    coordinatorName: 'Ust. Agus Salim',
    priority: 'sedang',
    status: 'menunggu',
    xpReward: 160,
    xpClaimed: false,
    handoverNotes:
      'Terdapat 2 pasien lansia dengan keluhan sesak yang sudah dijadwalkan untuk observasi dan kemungkinan rujukan ke RSUD pada shift siang.',
    updatedAt: 'Terjadwal hari ini',
    checklist: [
      {
        id: 'chk-301',
        label: 'Cek tabung oksigen ambulans, BBM armada, dan kit gawat darurat',
        completed: false,
      },
      {
        id: 'chk-302',
        label: 'Verifikasi daftar 65 warga lansia penerima pemeriksaan gratis',
        completed: false,
      },
      {
        id: 'chk-303',
        label: 'Pelaksanaan pemeriksaan dokter & edukasi minum obat teratur',
        completed: false,
      },
      {
        id: 'chk-304',
        label: 'Rekap jumlah pasien & resi pengeluaran farmasi ke portal audit',
        completed: false,
      },
    ],
  },
  {
    id: 'task-posko-4',
    title: 'Uji Kualitas Debit Air & Pelatihan Pengurus Wakaf Sumur Bor',
    description:
      'Pendampingan uji kekeruhan/pH air bersih sumur bor 90m dan serah terima jadwal perawatan pompa tenaga surya bersama takmir & karang taruna.',
    poskoName: 'Posko Wakaf Air Desa Tepus, Gunungkidul',
    campaignId: 'camp-3',
    category: 'pelaporan',
    categoryLabel: 'Audit & Pelaporan Lapangan',
    shiftTime: 'Shift Pagi · 08:00–11:30 WIB',
    dueDate: 'Kemarin',
    assigneeName: 'Ir. Wahyu Hidayat',
    assigneeId: 'vol-4',
    coordinatorName: 'Bpk. Suryanto (RW 04)',
    priority: 'reguler',
    status: 'selesai',
    xpReward: 150,
    xpClaimed: true,
    handoverNotes:
      'Seluruh kran komunal di 3 dusun telah mengalir normal dengan pH 7.2 (layak konsumsi). Berita acara pemeliharaan sudah ditandatangani warga.',
    updatedAt: 'Selesai · Kemarin 11:40 WIB',
    checklist: [
      {
        id: 'chk-401',
        label: 'Ambil sampel air bak penampungan 15.000 liter untuk uji pH & TDS',
        completed: true,
        completedAt: '08:30 WIB',
        completedBy: 'Ir. Wahyu Hidayat',
      },
      {
        id: 'chk-402',
        label: 'Pelatihan perawatan panel surya & filter pasir kepada 5 pemuda desa',
        completed: true,
        completedAt: '10:00 WIB',
        completedBy: 'Ir. Wahyu Hidayat',
      },
      {
        id: 'chk-403',
        label: 'Penandatanganan berita acara serah terima & upload verifikasi GPS',
        completed: true,
        completedAt: '11:25 WIB',
        completedBy: 'Bpk. Suryanto',
      },
    ],
  },
];
