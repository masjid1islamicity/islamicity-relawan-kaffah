import React, { useState, useMemo, useEffect } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  HeartHandshake,
  Plus,
  MapPin,
  Clock,
  Users,
  CheckCircle2,
  Download,
  ClipboardCheck,
  Sunrise,
  X,
  Trash2,
  Star
} from 'lucide-react';
import { Campaign, SocialCalendarEvent, SocialEventCategory } from '../types';
import {
  formatGregorianIndonesian,
  formatIsoDate,
  getHijriDate,
  getIslamicHighlightsForDate,
  IslamicDayHighlight
} from '../utils/hijriCalendar';

const STORAGE_KEY = 'islamicity_social_calendar_v1';

interface IslamicSocialCalendarModuleProps {
  campaigns: Campaign[];
  onOpenDonateModal?: (campaign?: Campaign) => void;
  onNavigateToFieldTasks?: () => void;
  onNavigateToSedekahSubuh?: () => void;
  onNotifyEventAction?: (title: string, message: string) => void;
}

type CalendarFilterType = 'all' | 'aksi_sosial' | 'hari_besar' | 'puasa_sunnah' | 'jumat_berkah';

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const CATEGORY_LABELS: Record<SocialEventCategory, string> = {
  jumat_barokah: 'Jum’at Barokah & Pangan',
  bencana: 'Siaga & Tanggap Bencana',
  pangan: 'Dapur Ummat & Sembako',
  pendidikan: 'Pendidikan & Santri Yatim',
  kesehatan: 'Klinik & Layanan Medis',
  wakaf: 'Wakaf Produktif & Air',
};

function createInitialEvents(today: Date): SocialCalendarEvent[] {
  const d0 = formatIsoDate(today);
  const dPlus2 = formatIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2));
  const dPlus5 = formatIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5));
  const dPlus9 = formatIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 9));

  return [
    {
      id: 'cal-ev-1',
      title: 'Briefing & Distribusi Logistik Dapur Ummat Posko Wilayah',
      dateIso: d0,
      timeRange: '08:00 - 12:00 WIB',
      location: 'Posko Utama Islamicity & Wilayah Terdampak',
      campaignId: 'camp-1',
      category: 'bencana',
      categoryLabel: 'Siaga & Tanggap Bencana',
      description:
        'Pengepakan paket sembako darurat, obat keluarga, dan koordinasi armada pengantaran ke posko warga.',
      volunteerQuota: 20,
      volunteersJoined: 15,
      userJoined: false,
    },
    {
      id: 'cal-ev-2',
      title: 'Klinik Keliling Lansia & Pemeriksaan Gizi Balita Dhuafa',
      dateIso: dPlus2,
      timeRange: '09:00 - 15:00 WIB',
      location: 'Posko Kesehatan Cidaun & Balai Warga',
      campaignId: 'camp-4',
      category: 'kesehatan',
      categoryLabel: 'Klinik & Layanan Medis',
      description:
        'Pemeriksaan kesehatan gratis, pembagian vitamin lansia, dan layanan antar jemput pasien rujukan.',
      volunteerQuota: 15,
      volunteersJoined: 11,
      userJoined: false,
    },
    {
      id: 'cal-ev-3',
      title: 'Santunan Beasiswa & Penguatan Hafalan Santri Yatim Pelosok',
      dateIso: dPlus5,
      timeRange: '13:00 - 17:00 WIB',
      location: 'Pesantren Tahfidz Binaan Sukabumi & Lebak',
      campaignId: 'camp-2',
      category: 'pendidikan',
      categoryLabel: 'Pendidikan & Santri Yatim',
      description:
        'Penyerahan paket kitab tahfidz, perlengkapan belajar, serta pendampingan motivasi literasi islami.',
      volunteerQuota: 18,
      volunteersJoined: 14,
      userJoined: false,
    },
    {
      id: 'cal-ev-4',
      title: 'Monitoring Instalasi Pipanisasi Wakaf Sumur Bor Desa',
      dateIso: dPlus9,
      timeRange: '07:30 - 12:30 WIB',
      location: 'Desa Tepus, Gunungkidul, D.I. Yogyakarta',
      campaignId: 'camp-3',
      category: 'wakaf',
      categoryLabel: 'Wakaf Produktif & Air',
      description:
        'Audit kualitas debit air bersih komunal bersama tokoh warga dan pelatihan perawatan pompa surya.',
      volunteerQuota: 12,
      volunteersJoined: 9,
      userJoined: false,
    },
  ];
}

function downloadIcsEvent(event: {
  title: string;
  dateIso: string;
  location: string;
  description: string;
}) {
  const compactDate = event.dateIso.replace(/-/g, '');
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Islamicity Relawan//Kalender Sosial Islam//ID',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@islamicity-relawan.org`,
    `DTSTAMP:${compactDate}T080000Z`,
    `DTSTART;VALUE=DATE:${compactDate}`,
    `SUMMARY:${event.title.replace(/\n/g, ' ')}`,
    `LOCATION:${event.location.replace(/\n/g, ' ')}`,
    `DESCRIPTION:${event.description.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Agenda_Islamicity_${event.dateIso}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const IslamicSocialCalendarModule: React.FC<IslamicSocialCalendarModuleProps> = ({
  campaigns,
  onOpenDonateModal,
  onNavigateToFieldTasks,
  onNavigateToSedekahSubuh,
  onNotifyEventAction,
}) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const todayIso = useMemo(() => formatIsoDate(today), [today]);
  const todayHijri = useMemo(() => getHijriDate(today), [today]);

  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth());
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);
  const [filterType, setFilterType] = useState<CalendarFilterType>('all');
  const [displayMode, setDisplayMode] = useState<'grid' | 'agenda'>('grid');

  const [customEvents, setCustomEvents] = useState<SocialCalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return createInitialEvents(today);
  });

  // Create new social event modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDateIso, setFormDateIso] = useState<string>(todayIso);
  const [formTimeRange, setFormTimeRange] = useState<string>('08:00 - 12:00 WIB');
  const [formLocation, setFormLocation] = useState<string>('Posko Masjid Agung Islamicity');
  const [formCategory, setFormCategory] = useState<SocialEventCategory>('jumat_barokah');
  const [formCampaignId, setFormCampaignId] = useState<string>(campaigns[0]?.id || 'camp-6');
  const [formQuota, setFormQuota] = useState<number>(20);
  const [formDescription, setFormDescription] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customEvents));
    } catch {
      // ignore storage quota errors
    }
  }, [customEvents]);

  // Scan next 380 days to find real upcoming Islamic moments (Ramadhan, Idul Fitri, Idul Adha, Next Puasa Sunnah)
  const upcomingMoments = useMemo(() => {
    let nextRamadhan: { date: Date; hijri: ReturnType<typeof getHijriDate> } | null = null;
    let nextIdulFitri: { date: Date; hijri: ReturnType<typeof getHijriDate> } | null = null;
    let nextIdulAdha: { date: Date; hijri: ReturnType<typeof getHijriDate> } | null = null;
    let nextPuasaSunnah: { date: Date; hijri: ReturnType<typeof getHijriDate>; title: string } | null = null;
    let nextMajorDay: { date: Date; hijri: ReturnType<typeof getHijriDate>; title: string } | null = null;

    for (let i = 0; i <= 380; i++) {
      const probe = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const h = getHijriDate(probe);
      const highlights = getIslamicHighlightsForDate(probe, h);

      if (!nextRamadhan && h.month === 9 && h.day === 1) {
        nextRamadhan = { date: probe, hijri: h };
      }
      if (!nextIdulFitri && h.month === 10 && h.day === 1) {
        nextIdulFitri = { date: probe, hijri: h };
      }
      if (!nextIdulAdha && h.month === 12 && h.day === 10) {
        nextIdulAdha = { date: probe, hijri: h };
      }
      if (!nextPuasaSunnah) {
        const ps = highlights.find((x) => x.type === 'puasa_sunnah');
        if (ps) nextPuasaSunnah = { date: probe, hijri: h, title: ps.title };
      }
      if (!nextMajorDay) {
        const hb = highlights.find((x) => x.type === 'hari_besar');
        if (hb) nextMajorDay = { date: probe, hijri: h, title: hb.title };
      }
    }

    return { nextRamadhan, nextIdulFitri, nextIdulAdha, nextPuasaSunnah, nextMajorDay };
  }, [today]);

  // Generate visible calendar month days + automatic Friday Jum'at Barokah events
  const monthDaysData = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startDayOfWeek = firstOfMonth.getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{
      date: Date;
      iso: string;
      isCurrentMonth: boolean;
      hijri: ReturnType<typeof getHijriDate>;
      highlights: IslamicDayHighlight[];
      events: SocialCalendarEvent[];
    }> = [];

    // Helper to build a cell entry
    const makeCell = (d: Date, isCurrentMonth: boolean) => {
      const iso = formatIsoDate(d);
      const hijri = getHijriDate(d);
      const highlights = getIslamicHighlightsForDate(d, hijri);
      const dayEvents = customEvents.filter((ev) => ev.dateIso === iso);

      // Inject recurring Jum'at Barokah event on Fridays if no custom Friday jumat_barokah already exists
      if (d.getDay() === 5 && !dayEvents.some((ev) => ev.category === 'jumat_barokah')) {
        dayEvents.unshift({
          id: `auto-jumat-${iso}`,
          title: 'Aksi Rutin Jum’at Barokah: Berbagi 2.500 Paket Makanan Sehat',
          dateIso: iso,
          timeRange: '10:30 - 13:30 WIB',
          location: 'Masjid Agung & Kawasan Dhuafa Jabodetabek',
          campaignId: 'camp-6',
          category: 'jumat_barokah',
          categoryLabel: 'Jum’at Barokah & Pangan',
          description:
            'Penyaluran nasi kotak bergizi ba’da Shalat Jum’at bagi jamaah dhuafa, petugas kebersihan, dan ojek online.',
          volunteerQuota: 25,
          volunteersJoined: 18,
          isRecurringFriday: true,
        });
      }

      return { date: d, iso, isCurrentMonth, hijri, highlights, events: dayEvents };
    };

    // Leading days from previous month
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      cells.push(makeCell(new Date(viewYear, viewMonth, -i), false));
    }
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(makeCell(new Date(viewYear, viewMonth, day), true));
    }
    // Trailing days to complete 6 rows (42 cells) or 5 rows (35 cells)
    const totalNeeded = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < totalNeeded) {
      cells.push(makeCell(new Date(viewYear, viewMonth + 1, nextDay++), false));
    }

    return cells;
  }, [viewYear, viewMonth, customEvents]);

  // Hijri span for the viewed month
  const viewedMonthGregorianTitle = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const viewedMonthHijriSpan = useMemo(() => {
    const startH = getHijriDate(new Date(viewYear, viewMonth, 1));
    const endH = getHijriDate(new Date(viewYear, viewMonth + 1, 0));
    if (startH.monthName === endH.monthName && startH.year === endH.year) {
      return `${startH.monthName} ${startH.year} H`;
    }
    if (startH.year === endH.year) {
      return `${startH.monthName} – ${endH.monthName} ${endH.year} H`;
    }
    return `${startH.monthName} ${startH.year} H – ${endH.monthName} ${endH.year} H`;
  }, [viewYear, viewMonth]);

  // Selected Day Details
  const selectedDayInfo = useMemo(() => {
    const found = monthDaysData.find((c) => c.iso === selectedIso);
    if (found) return found;
    const [y, m, d] = selectedIso.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const hijri = getHijriDate(dt);
    const highlights = getIslamicHighlightsForDate(dt, hijri);
    const events = customEvents.filter((ev) => ev.dateIso === selectedIso);
    if (dt.getDay() === 5 && !events.some((ev) => ev.category === 'jumat_barokah')) {
      events.unshift({
        id: `auto-jumat-${selectedIso}`,
        title: 'Aksi Rutin Jum’at Barokah: Berbagi 2.500 Paket Makanan Sehat',
        dateIso: selectedIso,
        timeRange: '10:30 - 13:30 WIB',
        location: 'Masjid Agung & Kawasan Dhuafa Jabodetabek',
        campaignId: 'camp-6',
        category: 'jumat_barokah',
        categoryLabel: 'Jum’at Barokah & Pangan',
        description:
          'Penyaluran nasi kotak bergizi ba’da Shalat Jum’at bagi jamaah dhuafa, petugas kebersihan, dan ojek online.',
        volunteerQuota: 25,
        volunteersJoined: 18,
        isRecurringFriday: true,
      });
    }
    return { date: dt, iso: selectedIso, isCurrentMonth: true, hijri, highlights, events };
  }, [monthDaysData, selectedIso, customEvents]);

  // Current Month Agenda Items for List View
  const currentMonthAgenda = useMemo(() => {
    return monthDaysData
      .filter((cell) => cell.isCurrentMonth)
      .filter((cell) => {
        if (filterType === 'all') return cell.events.length > 0 || cell.highlights.length > 0;
        if (filterType === 'aksi_sosial') return cell.events.length > 0;
        if (filterType === 'hari_besar') return cell.highlights.some((h) => h.type === 'hari_besar');
        if (filterType === 'puasa_sunnah') return cell.highlights.some((h) => h.type === 'puasa_sunnah');
        if (filterType === 'jumat_berkah') return cell.highlights.some((h) => h.type === 'jumat_berkah');
        return true;
      });
  }, [monthDaysData, filterType]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToDate = (d: Date) => {
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedIso(formatIsoDate(d));
  };

  const handleToggleJoinEvent = (ev: SocialCalendarEvent) => {
    const existing = customEvents.find((item) => item.id === ev.id);
    if (existing) {
      const nextJoined = !existing.userJoined;
      setCustomEvents((prev) =>
        prev.map((item) =>
          item.id === ev.id
            ? {
                ...item,
                userJoined: nextJoined,
                volunteersJoined: nextJoined
                  ? Math.min(item.volunteerQuota, item.volunteersJoined + 1)
                  : Math.max(0, item.volunteersJoined - 1),
              }
            : item
        )
      );
      onNotifyEventAction?.(
        nextJoined ? 'Agenda Relawan Terjadwal' : 'Partisipasi Agenda Dibatalkan',
        nextJoined
          ? `Anda terdaftar dalam aksi "${ev.title}" pada ${ev.dateIso} (${ev.timeRange}).`
          : `Pendaftaran Anda pada aksi "${ev.title}" telah diperbarui.`
      );
    } else {
      // Auto Friday event: save concrete copy so userJoined persists
      const materialized: SocialCalendarEvent = {
        ...ev,
        userJoined: true,
        volunteersJoined: Math.min(ev.volunteerQuota, ev.volunteersJoined + 1),
      };
      setCustomEvents((prev) => [...prev, materialized]);
      onNotifyEventAction?.(
        'Agenda Jum’at Barokah Terjadwal',
        `Pengingat aksi "${ev.title}" pada ${ev.dateIso} telah ditambahkan ke jadwal relawan Anda.`
      );
    }
  };

  const handleDeleteCustomEvent = (id: string) => {
    setCustomEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const newEv: SocialCalendarEvent = {
      id: `cal-user-${Date.now()}`,
      title: formTitle.trim(),
      dateIso: formDateIso || selectedIso,
      timeRange: formTimeRange.trim() || '08:00 - 12:00 WIB',
      location: formLocation.trim() || 'Posko Islamicity',
      campaignId: formCampaignId,
      category: formCategory,
      categoryLabel: CATEGORY_LABELS[formCategory],
      description:
        formDescription.trim() ||
        'Aksi kemanusiaan terstruktur bersama relawan posko Islamicity.',
      volunteerQuota: Math.max(1, Number(formQuota) || 15),
      volunteersJoined: 1,
      userJoined: true,
      isUserCreated: true,
    };

    setCustomEvents((prev) => [...prev, newEv]);
    const [y, m, d] = newEv.dateIso.split('-').map(Number);
    if (y && m && d) {
      jumpToDate(new Date(y, m - 1, d));
    }
    setIsAddModalOpen(false);
    setFormTitle('');
    setFormDescription('');
    onNotifyEventAction?.(
      'Agenda Aksi Sosial Ditambahkan',
      `"${newEv.title}" dijadwalkan pada ${newEv.dateIso} (${newEv.timeRange}).`
    );
  };

  const openModalForSelectedDate = () => {
    setFormDateIso(selectedIso);
    setIsAddModalOpen(true);
  };

  const dayMatchesFilter = (cell: (typeof monthDaysData)[0]): boolean => {
    if (filterType === 'all') return true;
    if (filterType === 'aksi_sosial') return cell.events.length > 0;
    if (filterType === 'hari_besar') return cell.highlights.some((h) => h.type === 'hari_besar');
    if (filterType === 'puasa_sunnah') return cell.highlights.some((h) => h.type === 'puasa_sunnah');
    if (filterType === 'jumat_berkah') return cell.highlights.some((h) => h.type === 'jumat_berkah');
    return true;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CalendarDays className="w-4 h-4 shrink-0" />
              <span>Kalender Hijriyah & Perencanaan Aksi Kemanusiaan</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-stone-600 dark:text-stone-300">
                Hari Ini: {todayHijri.formatted}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              Kalender Kegiatan Sosial & Hari Besar Islam
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl leading-relaxed">
              Sinkronisasi penanggalan Hijriyah, momentum Ramadhan & Idul Adha, jadwal Puasa Sunnah (Senin–Kamis, Ayyamul Bidh, Arafah, Asyura), serta agenda aksi relawan posko sosial.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => jumpToDate(today)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Ke Hari Ini
            </button>
            <button
              type="button"
              onClick={openModalForSelectedDate}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Rencanakan Aksi Sosial</span>
            </button>
          </div>
        </div>
      </div>

      {/* Upcoming Islamic Momentum Quick-Jump Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {upcomingMoments.nextPuasaSunnah && (
          <button
            type="button"
            onClick={() => jumpToDate(upcomingMoments.nextPuasaSunnah!.date)}
            className="text-left bg-white dark:bg-stone-900 hover:border-teal-500 dark:hover:border-teal-500 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-teal-700 dark:text-teal-400 font-semibold mb-1">
              <span className="inline-flex items-center gap-1.5">
                <Sun className="w-4 h-4 shrink-0" />
                <span>Puasa Sunnah Terdekat</span>
              </span>
              <span className="tabular-nums text-[11px] text-stone-500 dark:text-stone-400">
                {upcomingMoments.nextPuasaSunnah.hijri.formatted}
              </span>
            </div>
            <div className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {upcomingMoments.nextPuasaSunnah.title}
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
              {formatGregorianIndonesian(upcomingMoments.nextPuasaSunnah.date)}
            </div>
          </button>
        )}

        {upcomingMoments.nextRamadhan && (
          <button
            type="button"
            onClick={() => jumpToDate(upcomingMoments.nextRamadhan!.date)}
            className="text-left bg-white dark:bg-stone-900 hover:border-amber-500 dark:hover:border-amber-500 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-amber-700 dark:text-amber-400 font-semibold mb-1">
              <span className="inline-flex items-center gap-1.5">
                <Moon className="w-4 h-4 shrink-0" />
                <span>Menuju Bulan Suci Ramadhan</span>
              </span>
              <span className="tabular-nums text-[11px] text-stone-500 dark:text-stone-400">
                1 Ramadhan {upcomingMoments.nextRamadhan.hijri.year} H
              </span>
            </div>
            <div className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Awal Ramadhan & Posko Iftar Nasional
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
              Perkiraan: {formatGregorianIndonesian(upcomingMoments.nextRamadhan.date)}
            </div>
          </button>
        )}

        {upcomingMoments.nextIdulAdha && (
          <button
            type="button"
            onClick={() => jumpToDate(upcomingMoments.nextIdulAdha!.date)}
            className="text-left bg-white dark:bg-stone-900 hover:border-emerald-500 dark:hover:border-emerald-500 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-semibold mb-1">
              <span className="inline-flex items-center gap-1.5">
                <Star className="w-4 h-4 shrink-0" />
                <span>Hari Besar & Qurban</span>
              </span>
              <span className="tabular-nums text-[11px] text-stone-500 dark:text-stone-400">
                10 Zulhijah {upcomingMoments.nextIdulAdha.hijri.year} H
              </span>
            </div>
            <div className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Hari Raya Idul Adha & Distribusi Qurban
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
              Perkiraan: {formatGregorianIndonesian(upcomingMoments.nextIdulAdha.date)}
            </div>
          </button>
        )}
      </div>

      {/* Filter & View Mode Toolbar */}
      <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-100 dark:bg-stone-800 rounded-lg text-xs font-medium">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'aksi_sosial', label: 'Aksi Sosial' },
              { id: 'hari_besar', label: 'Hari Besar Islam' },
              { id: 'puasa_sunnah', label: 'Puasa Sunnah' },
              { id: 'jumat_berkah', label: 'Jum’at Barokah' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id)}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filterType === f.id
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 font-semibold shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          {/* Month Switcher */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="p-2 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-center min-w-[170px]">
              <div className="text-sm font-bold text-stone-900 dark:text-stone-100 capitalize">
                {viewedMonthGregorianTitle}
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                {viewedMonthHijriSpan}
              </div>
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="p-2 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Grid vs List Toggle */}
          <div className="inline-flex items-center p-1 bg-stone-100 dark:bg-stone-800 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                displayMode === 'grid'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 font-semibold shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              Kalender
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('agenda')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                displayMode === 'agenda'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 font-semibold shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              Daftar Agenda
            </button>
          </div>
        </div>
      </div>

      {/* Main 12-Column Calendar + Day Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Calendar Grid or Agenda List (8 Cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 sm:p-5 shadow-xs space-y-4">
          {displayMode === 'grid' ? (
            <>
              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-stone-600 dark:text-stone-400 pb-2 border-b border-stone-100 dark:border-stone-800">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  <span>Aksi Sosial Relawan</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span>Hari Besar Islam / Ramadhan</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  <span>Puasa Sunnah</span>
                </span>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-stone-500 dark:text-stone-400">
                {DAY_HEADERS.map((d, idx) => (
                  <div
                    key={d}
                    className={`py-1.5 ${idx === 5 ? 'text-emerald-700 dark:text-emerald-400 font-bold' : ''}`}
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Month Grid */}
              <div className="grid grid-cols-7 gap-1.5">
                {monthDaysData.map((cell) => {
                  const isToday = cell.iso === todayIso;
                  const isSelected = cell.iso === selectedIso;
                  const hasMajorDay = cell.highlights.some((h) => h.type === 'hari_besar');
                  const hasPuasa = cell.highlights.some((h) => h.type === 'puasa_sunnah');
                  const hasEvents = cell.events.length > 0;
                  const matches = dayMatchesFilter(cell);

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedIso(cell.iso)}
                      className={`min-h-[78px] sm:min-h-[88px] p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-500 ring-1 ring-emerald-500/30'
                          : isToday
                          ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-400 dark:border-amber-600'
                          : 'bg-stone-50/50 dark:bg-stone-950/40 border-stone-200/80 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                      } ${!cell.isCurrentMonth ? 'opacity-45' : ''} ${
                        !matches ? 'opacity-30' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1 w-full">
                        <span
                          className={`text-xs sm:text-sm font-bold tabular-nums ${
                            isToday
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-stone-900 dark:text-stone-100'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>
                        <span className="text-[10px] font-medium text-stone-500 dark:text-stone-400 tabular-nums truncate">
                          {cell.hijri.day} {cell.hijri.shortMonthName}
                        </span>
                      </div>

                      {/* Event & Islamic Highlight Labels/Dots */}
                      <div className="space-y-1 w-full mt-1">
                        {hasMajorDay && (
                          <div className="hidden sm:block text-[10px] font-semibold text-amber-800 dark:text-amber-300 truncate">
                            {cell.highlights.find((h) => h.type === 'hari_besar')?.title}
                          </div>
                        )}
                        {hasEvents && (
                          <div className="hidden sm:block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                            {cell.events[0].title}
                          </div>
                        )}
                        <div className="flex items-center gap-1 pt-0.5">
                          {hasEvents && (
                            <span
                              title="Ada aksi sosial relawan"
                              className="w-2 h-2 rounded-full bg-emerald-600 shrink-0"
                            />
                          )}
                          {hasMajorDay && (
                            <span
                              title="Hari Besar Islam"
                              className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                            />
                          )}
                          {hasPuasa && (
                            <span
                              title="Puasa Sunnah"
                              className="w-2 h-2 rounded-full bg-sky-500 shrink-0"
                            />
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            /* Chronological Agenda List View */
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {currentMonthAgenda.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-500 dark:text-stone-400">
                  Tidak ada agenda atau momentum Islam yang cocok dengan filter pada bulan ini.
                </div>
              ) : (
                currentMonthAgenda.map((cell) => (
                  <div
                    key={cell.iso}
                    onClick={() => setSelectedIso(cell.iso)}
                    className={`py-3.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-50 dark:hover:bg-stone-800/40 rounded-lg cursor-pointer transition-colors ${
                      selectedIso === cell.iso ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                          {formatGregorianIndonesian(cell.date)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {cell.hijri.formatted}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 dark:text-stone-300">
                        {cell.highlights.map((h) => (
                          <span key={h.id} className="font-medium">
                            • {h.title}
                          </span>
                        ))}
                        {cell.events.map((ev) => (
                          <span key={ev.id} className="font-semibold text-emerald-700 dark:text-emerald-400">
                            • {ev.title}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      Lihat Detail
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Selected Date Inspector (4 Cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs lg:sticky lg:top-24 space-y-5">
          {/* Date Header */}
          <div className="pb-4 border-b border-stone-200 dark:border-stone-800 space-y-1">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {selectedDayInfo.hijri.formatted}
            </div>
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {formatGregorianIndonesian(selectedDayInfo.date)}
            </h2>
            <div className="pt-2">
              <button
                type="button"
                onClick={openModalForSelectedDate}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Jadwalkan Aksi Sosial di Tanggal Ini</span>
              </button>
            </div>
          </div>

          {/* Islamic Highlights & Puasa Sunnah on Selected Day */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-stone-800 dark:text-stone-200">
              Momentum Islam & Puasa Sunnah
            </h3>

            {selectedDayInfo.highlights.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Tidak ada jadwal puasa sunnah khusus atau hari besar Islam pada tanggal ini. Tetap jaga amalan Sedekah Subuh dan khidmat relawan.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {selectedDayInfo.highlights.map((hl) => (
                  <div key={hl.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-stone-100">
                      {hl.type === 'hari_besar' && (
                        <Moon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      {hl.type === 'puasa_sunnah' && (
                        <Sun className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                      )}
                      {hl.type === 'jumat_berkah' && (
                        <HeartHandshake className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      <span>{hl.title}</span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {hl.description}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Rekomendasi Aksi: {hl.recommendedAction}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {onNavigateToSedekahSubuh && (
              <button
                type="button"
                onClick={onNavigateToSedekahSubuh}
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sunrise className="w-3.5 h-3.5" />
                <span>Tunaikan Sedekah Subuh Hari Ini</span>
              </button>
            )}
          </div>

          {/* Scheduled Social & Volunteer Events on Selected Day */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-stone-800 dark:text-stone-200">
                Agenda Aksi Kemanusiaan ({selectedDayInfo.events.length})
              </h3>
            </div>

            {selectedDayInfo.events.length === 0 ? (
              <div className="py-4 text-center space-y-2 bg-stone-50 dark:bg-stone-950/50 rounded-xl border border-stone-200/70 dark:border-stone-800 px-3">
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Belum ada aksi sosial terjadwal di tanggal ini.
                </p>
                <button
                  type="button"
                  onClick={openModalForSelectedDate}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Rencana Aksi</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayInfo.events.map((ev) => {
                  const targetCamp = campaigns.find((c) => c.id === ev.campaignId) || campaigns[0];
                  return (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {ev.categoryLabel}
                        </div>
                        {ev.isUserCreated && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomEvent(ev.id)}
                            title="Hapus agenda"
                            aria-label="Hapus agenda"
                            className="text-stone-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 leading-snug">
                        {ev.title}
                      </h4>
                      <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                        {ev.description}
                      </p>

                      <div className="space-y-1 text-[11px] text-stone-500 dark:text-stone-400">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span className="tabular-nums">{ev.timeRange}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>{ev.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {ev.volunteersJoined} / {ev.volunteerQuota} Relawan bergabung
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleJoinEvent(ev)}
                          className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                            ev.userJoined
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                              : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{ev.userJoined ? 'Terdaftar' : 'Ikut Aksi'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadIcsEvent(ev)}
                          title="Simpan ke Kalender (.ics)"
                          className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.ICS</span>
                        </button>

                        {onOpenDonateModal && (
                          <button
                            type="button"
                            onClick={() => onOpenDonateModal(targetCamp)}
                            title="Dukung donasi program ini"
                            className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-stone-900 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 cursor-pointer whitespace-nowrap"
                          >
                            Donasi
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {onNavigateToFieldTasks && (
              <button
                type="button"
                onClick={onNavigateToFieldTasks}
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Kelola Checklist Posko Terkait</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Add Social Event Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-stone-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 dark:border-stone-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  Rencanakan Aksi Sosial Baru
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Jadwalkan kegiatan kemanusiaan posko pada kalender Hijriyah & Masehi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Tutup modal agenda"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                  Nama Kegiatan Sosial
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Contoh: Dapur Iftar Buka Puasa Sunnah & Santunan Yatim"
                  className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Tanggal Pelaksanaan
                  </label>
                  <input
                    type="date"
                    required
                    value={formDateIso}
                    onChange={(e) => setFormDateIso(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Waktu / Shift
                  </label>
                  <input
                    type="text"
                    value={formTimeRange}
                    onChange={(e) => setFormTimeRange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Kategori Aksi
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as SocialEventCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Kuota Relawan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={formQuota}
                    onChange={(e) => setFormQuota(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Lokasi / Posko
                  </label>
                  <input
                    type="text"
                    required
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Tautkan Program
                  </label>
                  <select
                    value={formCampaignId}
                    onChange={(e) => setFormCampaignId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                  Deskripsi Rencana Aksi
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Detail kegiatan, sasaran mustahik, dan kebutuhan logistik..."
                  className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg font-semibold text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg font-semibold text-white bg-emerald-700 hover:bg-emerald-600 cursor-pointer"
                >
                  Simpan ke Kalender
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
