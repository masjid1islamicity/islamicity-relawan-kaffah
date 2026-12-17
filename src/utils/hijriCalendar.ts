export interface HijriDateInfo {
  day: number;
  month: number; // 1 - 12
  year: number;
  monthName: string;
  shortMonthName: string;
  formatted: string;
}

export interface IslamicDayHighlight {
  id: string;
  type: 'hari_besar' | 'puasa_sunnah' | 'jumat_berkah';
  title: string;
  description: string;
  recommendedAction: string;
}

export const HIJRI_MONTH_NAMES = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  'Sya’ban',
  'Ramadhan',
  'Syawal',
  'Zulkaidah',
  'Zulhijah',
];

export const HIJRI_SHORT_NAMES = [
  'Muh',
  'Saf',
  'RAw',
  'RAk',
  'JAw',
  'JAk',
  'Raj',
  'Syb',
  'Ram',
  'Syw',
  'Zkd',
  'Zlh',
];

/**
 * Fallback Kuwaiti / tabular Islamic calendar conversion if Intl islamic-umalqura is unavailable.
 */
function fallbackGregorianToHijri(date: Date): { day: number; month: number; year: number } {
  const day = date.getDate();
  const month = date.getMonth();
  const year = date.getFullYear();

  let m = month + 1;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }

  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;

  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;
  const iYear = 10631 / 30;
  const epochAstro = 1948084;
  const shift1 = 8.01 / 60;

  let z = jd - epochAstro;
  const cyc = Math.floor(z / 10631);
  z -= 10631 * cyc;
  const j = Math.floor((z - shift1) / iYear);
  const iy = 30 * cyc + j;
  z -= Math.floor(j * iYear + shift1);
  let im = Math.floor((z + 28.5001) / 29.5);
  if (im === 13) im = 12;
  const id = Math.max(1, Math.min(30, z - Math.floor(29.5001 * im - 29)));

  return { day: id, month: im, year: iy };
}

/**
 * Converts a Gregorian Date to Hijri using Intl Umm al-Qura calendar with deterministic fallback.
 */
export function getHijriDate(date: Date): HijriDateInfo {
  let day = 1;
  let month = 1;
  let year = 1448;

  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const dPart = parts.find((p) => p.type === 'day')?.value;
    const mPart = parts.find((p) => p.type === 'month')?.value;
    const yPart = parts.find((p) => p.type === 'year')?.value;

    const parsedD = dPart ? parseInt(dPart, 10) : NaN;
    const parsedM = mPart ? parseInt(mPart, 10) : NaN;
    const parsedY = yPart ? parseInt(yPart, 10) : NaN;

    if (!isNaN(parsedD) && !isNaN(parsedM) && !isNaN(parsedY) && parsedM >= 1 && parsedM <= 12) {
      day = parsedD;
      month = parsedM;
      year = parsedY;
    } else {
      const fb = fallbackGregorianToHijri(date);
      day = fb.day;
      month = fb.month;
      year = fb.year;
    }
  } catch {
    const fb = fallbackGregorianToHijri(date);
    day = fb.day;
    month = fb.month;
    year = fb.year;
  }

  const monthName = HIJRI_MONTH_NAMES[month - 1] || 'Muharram';
  const shortMonthName = HIJRI_SHORT_NAMES[month - 1] || 'Muh';

  return {
    day,
    month,
    year,
    monthName,
    shortMonthName,
    formatted: `${day} ${monthName} ${year} H`,
  };
}

/**
 * Returns Islamic Major Days, Ramadhan milestones, and Puasa Sunnah schedules for a given Gregorian date.
 */
export function getIslamicHighlightsForDate(date: Date, hijri?: HijriDateInfo): IslamicDayHighlight[] {
  const h = hijri || getHijriDate(date);
  const dow = date.getDay(); // 0 = Sun, 1 = Mon, ..., 5 = Fri
  const highlights: IslamicDayHighlight[] = [];

  const isIdulFitri = h.month === 10 && h.day === 1;
  const isIdulAdha = h.month === 12 && h.day === 10;
  const isTasyrik = h.month === 12 && h.day >= 11 && h.day <= 13;
  const isRamadhan = h.month === 9;
  const isProhibitedFastingDay = isIdulFitri || isIdulAdha || isTasyrik;

  // 1. Hari Besar Islam & Momentum Sosial
  if (h.month === 1 && h.day === 1) {
    highlights.push({
      id: `hb-muharram-${h.year}`,
      type: 'hari_besar',
      title: 'Tahun Baru Islam 1 Muharram',
      description: 'Momentum refleksi hijrah menuju kemandirian umat dan solidaritas sosial.',
      recommendedAction: 'Santunan anak yatim & paket pendidikan santri dhuafa.',
    });
  }
  if (h.month === 1 && h.day === 9) {
    highlights.push({
      id: `hb-tasua-${h.year}`,
      type: 'puasa_sunnah',
      title: 'Puasa Sunnah Tasu’a (9 Muharram)',
      description: 'Puasa sunnah mengiringi hari Asyura sebagaimana anjuran Rasulullah SAW.',
      recommendedAction: 'Program berbagi paket sahur & buka puasa sunnah.',
    });
  }
  if (h.month === 1 && h.day === 10) {
    highlights.push({
      id: `hb-asyura-${h.year}`,
      type: 'hari_besar',
      title: 'Hari Asyura (10 Muharram)',
      description: 'Hari penuh keutamaan untuk berpuasa Asyura (menghapus dosa setahun lalu) & memuliakan anak yatim.',
      recommendedAction: 'Gelaran Lebaran Yatim & penyaluran beasiswa tahfidz.',
    });
  }
  if (h.month === 3 && h.day === 12) {
    highlights.push({
      id: `hb-maulid-${h.year}`,
      type: 'hari_besar',
      title: 'Maulid Nabi Muhammad SAW (12 Rabiul Awal)',
      description: 'Peringatan kelahiran teladan kasih sayang semesta alam (Rahmatan lil ‘Alamin).',
      recommendedAction: 'Dapur umum sedekah makanan & khidmat layanan kesehatan dhuafa.',
    });
  }
  if (h.month === 7 && h.day === 27) {
    highlights.push({
      id: `hb-isramiraj-${h.year}`,
      type: 'hari_besar',
      title: 'Isra Mi’raj Nabi Muhammad SAW (27 Rajab)',
      description: 'Momentum menguatkan ibadah shalat sekaligus kepedulian terhadap kemaslahatan masjid & jamaah.',
      recommendedAction: 'Wakaf air bersih masjid & bakti sosial marbot.',
    });
  }
  if (h.month === 8 && h.day === 15) {
    highlights.push({
      id: `hb-nisfu-syaban-${h.year}`,
      type: 'hari_besar',
      title: 'Nisfu Sya’ban (15 Sya’ban)',
      description: 'Pertengahan bulan Sya’ban sebagai gerbang persiapan ruhiyah dan logistik Ramadhan.',
      recommendedAction: 'Inventarisasi stok gudang posko pangan & pendataan mustahik Ramadhan.',
    });
  }
  if (h.month === 9 && h.day === 1) {
    highlights.push({
      id: `hb-awal-ramadhan-${h.year}`,
      type: 'hari_besar',
      title: 'Awal Bulan Suci Ramadhan (1 Ramadhan)',
      description: 'Dimulainya ibadah puasa wajib Ramadhan dan pelipatgandaan pahala sedekah.',
      recommendedAction: 'Aktivasi Posko Iftar (Buka Puasa) & paket sembako keluarga prasejahtera.',
    });
  }
  if (h.month === 9 && h.day === 17) {
    highlights.push({
      id: `hb-nuzulul-${h.year}`,
      type: 'hari_besar',
      title: 'Nuzulul Qur’an (17 Ramadhan)',
      description: 'Peringatan turunnya Al-Qur’an sebagai petunjuk bagi manusia.',
      recommendedAction: 'Distribusi wakaf mushaf Al-Qur’an & santunan santri penghafal Qur’an.',
    });
  }
  if (h.month === 9 && h.day >= 21 && h.day <= 29 && h.day % 2 === 1) {
    highlights.push({
      id: `hb-lailatulqadar-${h.day}-${h.year}`,
      type: 'hari_besar',
      title: `Malam Ganjil 10 Akhir Ramadhan (${h.day} Ramadhan)`,
      description: 'Ikhtiar menjemput Lailatul Qadar dengan i’tikaf, doa, dan penunaian Zakat Fitrah / Maal.',
      recommendedAction: 'Percepatan penyaluran Zakat Fitrah & Bingkisan Lebaran Dhuafa.',
    });
  }
  if (isIdulFitri) {
    highlights.push({
      id: `hb-idulfitri-${h.year}`,
      type: 'hari_besar',
      title: 'Hari Raya Idul Fitri (1 Syawal)',
      description: 'Hari kemenangan umat Islam setelah menunaikan ibadah Ramadhan (dilarang berpuasa).',
      recommendedAction: 'Shalat Id berjamaah, silaturahmi, dan memastikan seluruh Zakat Fitrah telah tersalurkan.',
    });
  }
  if (h.month === 12 && h.day >= 1 && h.day <= 8) {
    highlights.push({
      id: `ps-zulhijah-${h.day}-${h.year}`,
      type: 'puasa_sunnah',
      title: `Puasa Awal Zulhijah (${h.day} Zulhijah)`,
      description: 'Sepuluh hari pertama Zulhijah adalah hari-hari yang paling dicintai Allah untuk beramal shalih.',
      recommendedAction: 'Persiapan pendataan penerima daging qurban & Sedekah Subuh rutin.',
    });
  }
  if (h.month === 12 && h.day === 9) {
    highlights.push({
      id: `hb-arafah-${h.year}`,
      type: 'puasa_sunnah',
      title: 'Puasa Sunnah Arafah (9 Zulhijah)',
      description: 'Puasa sunnah utama bagi yang tidak berhaji (menghapus dosa setahun lalu dan setahun akan datang).',
      recommendedAction: 'Finalisasi posko penyembelihan & distribusi qurban pelosok.',
    });
  }
  if (isIdulAdha) {
    highlights.push({
      id: `hb-iduladha-${h.year}`,
      type: 'hari_besar',
      title: 'Hari Raya Idul Adha (10 Zulhijah)',
      description: 'Hari Raya Qurban (dilarang berpuasa). Simbol ketakwaan dan kepedulian berbagi gizi kepada dhuafa.',
      recommendedAction: 'Operasional posko pemotongan & distribusi paket daging qurban higienis.',
    });
  }
  if (isTasyrik) {
    highlights.push({
      id: `hb-tasyrik-${h.day}-${h.year}`,
      type: 'hari_besar',
      title: `Hari Tasyrik (${h.day} Zulhijah)`,
      description: 'Hari makan, minum, dan berdzikir (dilarang berpuasa). Masa penyembelihan dan distribusi qurban.',
      recommendedAction: 'Distribusi lanjutan daging qurban & olahan bergizi ke daerah 3T.',
    });
  }

  // 2. Puasa Sunnah Syawal (2-7 Syawal)
  if (h.month === 10 && h.day >= 2 && h.day <= 7) {
    highlights.push({
      id: `ps-syawal-${h.day}-${h.year}`,
      type: 'puasa_sunnah',
      title: `Puasa Sunnah Syawal (${h.day} Syawal)`,
      description: 'Menyempurnakan puasa Ramadhan dengan 6 hari di bulan Syawal berpahala seperti puasa setahun penuh.',
      recommendedAction: 'Kegiatan buka puasa bersama relawan & santri yatim.',
    });
  }

  // 3. Puasa Ayyamul Bidh (13, 14, 15 Hijriyah — kecuali 13 Zulhijah & Ramadhan)
  if (!isRamadhan && !isTasyrik && (h.day === 13 || h.day === 14 || h.day === 15)) {
    highlights.push({
      id: `ps-ayyamulbidh-${h.month}-${h.day}`,
      type: 'puasa_sunnah',
      title: `Puasa Ayyamul Bidh (${h.day} ${h.monthName})`,
      description: 'Puasa sunnah pertengahan bulan Hijriyah (tanggal 13, 14, 15 setiap bulan Qamariyah).',
      recommendedAction: 'Berbagi takjil buka puasa sunnah di masjid posko.',
    });
  }

  // 4. Puasa Senin & Kamis (kecuali Ramadhan & hari haram puasa)
  if (!isRamadhan && !isProhibitedFastingDay && (dow === 1 || dow === 4)) {
    const dayLabel = dow === 1 ? 'Senin' : 'Kamis';
    highlights.push({
      id: `ps-seninkamis-${date.toISOString().slice(0, 10)}`,
      type: 'puasa_sunnah',
      title: `Puasa Sunnah Hari ${dayLabel}`,
      description: `Hari ${dayLabel} merupakan waktu diangkatnya catatan amal manusia; disunnahkan berpuasa dan bersedekah.`,
      recommendedAction: 'Dukung dapur buka puasa sunnah bagi santri & pekerja harian.',
    });
  }

  // 5. Jum'at Berkah (Sayyidul Ayyam)
  if (dow === 5) {
    highlights.push({
      id: `jb-friday-${date.toISOString().slice(0, 10)}`,
      type: 'jumat_berkah',
      title: 'Sayyidul Ayyam · Program Jum’at Barokah',
      description: 'Hari terbaik sepanjang pekan untuk memperbanyak shalawat, sedekah makanan (Ith’amut Tha’am), dan membantu dhuafa.',
      recommendedAction: 'Penyaluran rutin nasi kotak bergizi & sembako ba’da Shalat Jum’at.',
    });
  }

  return highlights;
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatGregorianIndonesian(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
