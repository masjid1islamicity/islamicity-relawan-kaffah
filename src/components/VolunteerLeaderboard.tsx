import React, { useState, useMemo } from 'react';
import { 
  Trophy, 
  Crown, 
  Medal, 
  Award, 
  Sparkles, 
  ShieldCheck, 
  Flame, 
  HeartPulse, 
  BookOpen, 
  Sun, 
  CheckCircle2, 
  Clock, 
  Users, 
  ArrowUpRight, 
  Search, 
  Filter, 
  ChevronRight, 
  Star, 
  Zap,
  TrendingUp,
  MapPin,
  HeartHandshake
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { VolunteerProfile, VolunteerBadge } from '../types';

interface VolunteerLeaderboardProps {
  profiles: VolunteerProfile[];
  onSelectVolunteer: (volunteerId: string) => void;
  onOpenCurriculum?: () => void;
}

type SortOption = 'xp' | 'badges' | 'hours' | 'beneficiaries';

export const VolunteerLeaderboard: React.FC<VolunteerLeaderboardProps> = ({
  profiles,
  onSelectVolunteer,
  onOpenCurriculum
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('xp');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedPreviewVolunteer, setSelectedPreviewVolunteer] = useState<VolunteerProfile | null>(null);

  // Trigger celebration confetti
  const triggerConfetti = () => {
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 }
    });
  };

  // Helper to extract badge icon component
  const renderBadgeIcon = (iconName: string, className = 'w-3.5 h-3.5') => {
    switch (iconName) {
      case 'ShieldCheck': return <ShieldCheck className={className} />;
      case 'Flame': return <Flame className={className} />;
      case 'HeartPulse': return <HeartPulse className={className} />;
      case 'CheckCircle2': return <CheckCircle2 className={className} />;
      case 'Sun': return <Sun className={className} />;
      case 'BookOpen': return <BookOpen className={className} />;
      case 'Sparkles': return <Sparkles className={className} />;
      default: return <Award className={className} />;
    }
  };

  // Filter & sort volunteers
  const rankedVolunteers = useMemo(() => {
    let list = [...profiles];

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(v => 
        v.name.toLowerCase().includes(q) ||
        v.titleBadge.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.skills.some(s => s.toLowerCase().includes(q))
      );
    }

    // Filter by category / specialty
    if (categoryFilter !== 'all') {
      list = list.filter(v => {
        const titleAndSkills = (v.titleBadge + ' ' + v.skills.join(' ')).toLowerCase();
        if (categoryFilter === 'medis') return titleAndSkills.includes('medis') || titleAndSkills.includes('dokter') || titleAndSkills.includes('farmasi') || titleAndSkills.includes('p3k');
        if (categoryFilter === 'bencana') return titleAndSkills.includes('bencana') || titleAndSkills.includes('sar') || titleAndSkills.includes('rescue') || titleAndSkills.includes('huntara');
        if (categoryFilter === 'pendidikan') return titleAndSkills.includes('pendidikan') || titleAndSkills.includes('santri') || titleAndSkills.includes('quran') || titleAndSkills.includes('dai') || titleAndSkills.includes('psikolog');
        if (categoryFilter === 'wakaf') return titleAndSkills.includes('air') || titleAndSkills.includes('wakaf') || titleAndSkills.includes('geologi') || titleAndSkills.includes('subuh');
        return true;
      });
    }

    // Sort based on chosen metric
    list.sort((a, b) => {
      if (sortBy === 'xp') {
        return b.volunteerLevel.xp - a.volunteerLevel.xp;
      }
      if (sortBy === 'badges') {
        const aBadges = a.badges.filter(badge => badge.isUnlocked).length;
        const bBadges = b.badges.filter(badge => badge.isUnlocked).length;
        if (bBadges !== aBadges) return bBadges - aBadges;
        return b.volunteerLevel.xp - a.volunteerLevel.xp;
      }
      if (sortBy === 'hours') {
        return b.stats.totalHours - a.stats.totalHours;
      }
      if (sortBy === 'beneficiaries') {
        return b.stats.beneficiariesHelped - a.stats.beneficiariesHelped;
      }
      return 0;
    });

    return list;
  }, [profiles, sortBy, searchQuery, categoryFilter]);

  // Restrict to Top 10 for the primary leaderboard
  const top10 = useMemo(() => rankedVolunteers.slice(0, 10), [rankedVolunteers]);

  // Podium ranks
  const firstPlace = top10[0];
  const secondPlace = top10[1];
  const thirdPlace = top10[2];
  const runnersUp = top10.slice(3);

  // Overall community metrics
  const totalCommunityXP = useMemo(() => profiles.reduce((acc, p) => acc + p.volunteerLevel.xp, 0), [profiles]);
  const totalBadgesEarned = useMemo(() => profiles.reduce((acc, p) => acc + p.badges.filter(b => b.isUnlocked).length, 0), [profiles]);
  const totalServiceHours = useMemo(() => profiles.reduce((acc, p) => acc + p.stats.totalHours, 0), [profiles]);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero Banner Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 via-teal-900 to-stone-900 text-white p-6 sm:p-8 shadow-xl border border-emerald-700/40">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/80 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Papan Peringkat Khidmat Relawan Islamicity</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-serif">
              Top 10 Relawan Berdedikasi & Penjaga Amanah
            </h1>

            <p className="text-sm text-emerald-100/90 leading-relaxed font-sans">
              Penghargaan atas keikhlasan waktu, peluh, dan kompetensi relawan lapangan dalam melayani mustahik.
              Diperingkat transparan berdasarkan akumulasi <span className="text-amber-300 font-bold">XP Khidmat</span>, verifikasi <span className="text-emerald-300 font-bold">Lencana Syariah</span>, serta jam pengabdian nyata.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-stone-300">
              <span className="italic text-amber-200">
                &ldquo;Fastabiqul khairat — Berlomba-lombalah dalam berbuat kebaikan&rdquo; (QS. Al-Baqarah: 148)
              </span>
            </div>
          </div>

          {/* Quick CTA to Volunteer Curriculum & Confetti */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full sm:w-auto shrink-0">
            <button
              onClick={triggerConfetti}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs shadow-md transition-all active:scale-95 border border-amber-300"
            >
              <Sparkles className="w-4 h-4 text-amber-900" />
              <span>Beri Apresiasi Ummat 🎉</span>
            </button>
            {onOpenCurriculum && (
              <button
                onClick={onOpenCurriculum}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800/70 hover:bg-emerald-700 text-white font-medium text-xs border border-emerald-500/40 transition-colors"
              >
                <Zap className="w-4 h-4 text-emerald-300" />
                <span>Pelajari Kurikulum (+XP)</span>
              </button>
            )}
          </div>
        </div>

        {/* Global Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-emerald-800/60">
          <div className="bg-stone-900/60 backdrop-blur-xs rounded-xl p-3 border border-emerald-500/20">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-1">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>Relawan Terdaftar</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-white">
              {profiles.length} <span className="text-xs font-normal text-emerald-400">Jiwa</span>
            </div>
          </div>

          <div className="bg-stone-900/60 backdrop-blur-xs rounded-xl p-3 border border-emerald-500/20">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Total XP Khidmat</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-amber-300">
              {totalCommunityXP.toLocaleString('id-ID')} <span className="text-xs font-normal text-stone-300">XP</span>
            </div>
          </div>

          <div className="bg-stone-900/60 backdrop-blur-xs rounded-xl p-3 border border-emerald-500/20">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-1">
              <Award className="w-3.5 h-3.5 text-teal-400" />
              <span>Lencana Diterbitkan</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-teal-200">
              {totalBadgesEarned} <span className="text-xs font-normal text-stone-300">Lencana</span>
            </div>
          </div>

          <div className="bg-stone-900/60 backdrop-blur-xs rounded-xl p-3 border border-emerald-500/20">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Total Jam Pengabdian</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-white">
              {totalServiceHours} <span className="text-xs font-normal text-emerald-400">Jam</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Sort Controls Toolbar */}
      <div className="bg-white dark:bg-stone-900 rounded-xl p-4 shadow-sm border border-stone-200 dark:border-stone-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Cari nama relawan, spesialisasi, kota..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 text-sm pl-9 pr-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 placeholder-stone-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
            >
              Hapus
            </button>
          )}
        </div>

        {/* Filter & Sorting Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-300">
            <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 text-xs rounded-lg px-2.5 py-1.5 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Semua Bidang</option>
              <option value="medis">Medis & P3K</option>
              <option value="bencana">Tanggap Bencana & SAR</option>
              <option value="pendidikan">Pendidikan & Dakwah</option>
              <option value="wakaf">Wakaf Air & Fajar</option>
            </select>
          </div>

          {/* Sort Tabs */}
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-lg text-xs font-medium">
            <span className="text-[11px] text-stone-400 px-2 hidden sm:inline">Urutkan:</span>
            <button
              onClick={() => setSortBy('xp')}
              className={`px-3 py-1 rounded-md transition-all ${
                sortBy === 'xp'
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              XP Tertinggi
            </button>
            <button
              onClick={() => setSortBy('badges')}
              className={`px-3 py-1 rounded-md transition-all ${
                sortBy === 'badges'
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Lencana
            </button>
            <button
              onClick={() => setSortBy('hours')}
              className={`px-3 py-1 rounded-md transition-all ${
                sortBy === 'hours'
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Jam Khidmat
            </button>
            <button
              onClick={() => setSortBy('beneficiaries')}
              className={`px-3 py-1 rounded-md transition-all ${
                sortBy === 'beneficiaries'
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Dampak Jiwa
            </button>
          </div>
        </div>
      </div>

      {/* TOP 3 PODIUM SECTION */}
      {rankedVolunteers.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <span>Podium Kehormatan (Peringkat 1, 2, 3)</span>
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Berdasarkan {sortBy === 'xp' ? 'Poin XP' : sortBy === 'badges' ? 'Lencana' : sortBy === 'hours' ? 'Jam Khidmat' : 'Penerima Manfaat'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end">
            {/* 2nd PLACE - SILVER (Left on desktop) */}
            {secondPlace && (
              <div 
                className="order-2 md:order-1 bg-white dark:bg-stone-900 rounded-2xl p-5 border-2 border-stone-300 dark:border-stone-700 shadow-md hover:shadow-lg transition-all flex flex-col justify-between relative group"
              >
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-stone-200 dark:bg-stone-700 text-stone-800 dark:text-stone-200 border border-stone-400 dark:border-stone-600 px-3 py-0.5 rounded-full text-xs font-black flex items-center gap-1 shadow-xs">
                  <Medal className="w-3.5 h-3.5 text-stone-500 dark:text-stone-300" />
                  <span>Peringkat 2 (Perak)</span>
                </div>

                <div className="pt-2 text-center space-y-3">
                  <div className="relative inline-block mx-auto">
                    <img
                      src={secondPlace.avatarUrl}
                      alt={secondPlace.name}
                      className="w-20 h-20 rounded-full object-cover border-4 border-stone-300 dark:border-stone-600 shadow-md group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-stone-700 text-white text-[11px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white dark:border-stone-900">
                      2
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {secondPlace.name}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-1">
                      {secondPlace.titleBadge}
                    </p>
                    <div className="flex items-center justify-center gap-1 text-[11px] text-stone-500 mt-1">
                      <MapPin className="w-3 h-3 text-stone-400" />
                      <span>{secondPlace.city}</span>
                    </div>
                  </div>

                  {/* Level & XP */}
                  <div className="bg-stone-50 dark:bg-stone-800/80 rounded-xl p-3 border border-stone-200 dark:border-stone-700">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-stone-500 dark:text-stone-400 font-medium">Level {secondPlace.volunteerLevel.currentLevel}</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {secondPlace.volunteerLevel.xp.toLocaleString('id-ID')} XP
                      </span>
                    </div>
                    <div className="w-full bg-stone-200 dark:bg-stone-700 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${Math.min(100, (secondPlace.volunteerLevel.xp / secondPlace.volunteerLevel.nextLevelXp) * 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-stone-400 mt-1">
                      <span>{secondPlace.volunteerLevel.levelName}</span>
                      <span>Target: {secondPlace.volunteerLevel.nextLevelXp} XP</span>
                    </div>
                  </div>

                  {/* Badges & Stats */}
                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="bg-stone-100 dark:bg-stone-800 p-2 rounded-lg">
                      <span className="text-stone-400 block text-[10px]">Lencana</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1">
                        <Award className="w-3.5 h-3.5 text-stone-500" />
                        {secondPlace.badges.filter(b => b.isUnlocked).length} Terbuka
                      </span>
                    </div>
                    <div className="bg-stone-100 dark:bg-stone-800 p-2 rounded-lg">
                      <span className="text-stone-400 block text-[10px]">Jam Khidmat</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-500" />
                        {secondPlace.stats.totalHours} Jam
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-200 dark:border-stone-800">
                  <button
                    onClick={() => onSelectVolunteer(secondPlace.id)}
                    className="w-full py-2 px-3 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Buka Portofolio Lengkap</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* 1st PLACE - GOLD (Center, prominent height) */}
            {firstPlace && (
              <div 
                className="order-1 md:order-2 bg-gradient-to-b from-amber-500/10 via-white to-white dark:from-amber-500/20 dark:via-stone-900 dark:to-stone-900 rounded-2xl p-6 border-2 border-amber-400 dark:border-amber-500 shadow-xl relative group transform md:-translate-y-2"
              >
                {/* Crown Rank Badge */}
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 px-4 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-md border border-amber-300">
                  <Crown className="w-4 h-4 text-stone-950 fill-stone-950" />
                  <span>JUARA 1 (EMAS KHIDMAT)</span>
                </div>

                <div className="pt-2 text-center space-y-3.5">
                  <div className="relative inline-block mx-auto">
                    <div className="absolute -inset-1 bg-gradient-to-r from-amber-400 to-amber-600 rounded-full blur-xs opacity-75 group-hover:opacity-100 transition duration-300" />
                    <img
                      src={firstPlace.avatarUrl}
                      alt={firstPlace.name}
                      className="relative w-24 h-24 rounded-full object-cover border-4 border-amber-400 shadow-lg group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-amber-500 text-stone-950 text-xs font-black w-7 h-7 rounded-full flex items-center justify-center border-2 border-white dark:border-stone-900 shadow-md">
                      1
                    </div>
                  </div>

                  <div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-full mb-1">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span>Duta Teladan Utama</span>
                    </div>
                    <h3 className="font-extrabold text-lg text-stone-900 dark:text-white group-hover:text-amber-500 transition-colors">
                      {firstPlace.name}
                    </h3>
                    <p className="text-xs font-medium text-stone-600 dark:text-stone-300 line-clamp-1">
                      {firstPlace.titleBadge}
                    </p>
                    <div className="flex items-center justify-center gap-1 text-[11px] text-stone-500 mt-1">
                      <MapPin className="w-3 h-3 text-stone-400" />
                      <span>{firstPlace.city}</span>
                      <span>•</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">Reliabilitas {firstPlace.reliabilityScore}%</span>
                    </div>
                  </div>

                  {/* Level & XP Box */}
                  <div className="bg-amber-500/10 dark:bg-amber-500/10 rounded-xl p-3.5 border border-amber-300 dark:border-amber-500/30">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-bold text-stone-700 dark:text-stone-200">
                        Tingkat {firstPlace.volunteerLevel.currentLevel}: {firstPlace.volunteerLevel.levelName}
                      </span>
                      <span className="font-black text-amber-600 dark:text-amber-400 flex items-center gap-1 text-sm">
                        <Zap className="w-4 h-4 fill-amber-500 text-amber-500" />
                        {firstPlace.volunteerLevel.xp.toLocaleString('id-ID')} XP
                      </span>
                    </div>
                    <div className="w-full bg-stone-200 dark:bg-stone-700 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-amber-500 to-amber-600 h-full rounded-full"
                        style={{ width: `${Math.min(100, (firstPlace.volunteerLevel.xp / firstPlace.volunteerLevel.nextLevelXp) * 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-stone-500 dark:text-stone-400 mt-1.5">
                      <span>Progres Naik Level</span>
                      <span>Menuju {firstPlace.volunteerLevel.nextLevelXp} XP</span>
                    </div>
                  </div>

                  {/* Highlights Grid */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-stone-100 dark:bg-stone-800 p-2 rounded-lg">
                      <span className="text-stone-400 block text-[10px]">Lencana</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        {firstPlace.badges.filter(b => b.isUnlocked).length}
                      </span>
                    </div>
                    <div className="bg-stone-100 dark:bg-stone-800 p-2 rounded-lg">
                      <span className="text-stone-400 block text-[10px]">Khidmat</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-500" />
                        {firstPlace.stats.totalHours}j
                      </span>
                    </div>
                    <div className="bg-stone-100 dark:bg-stone-800 p-2 rounded-lg">
                      <span className="text-stone-400 block text-[10px]">Dampak</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1">
                        <Users className="w-3.5 h-3.5 text-blue-500" />
                        {firstPlace.stats.beneficiariesHelped}
                      </span>
                    </div>
                  </div>

                  {/* Mini Badges Icons Preview */}
                  <div className="flex items-center justify-center gap-1.5 pt-1">
                    {firstPlace.badges.filter(b => b.isUnlocked).slice(0, 5).map(badge => (
                      <div
                        key={badge.id}
                        title={`${badge.name}: ${badge.description}`}
                        className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700/60 flex items-center justify-center text-amber-700 dark:text-amber-300 text-xs shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                      >
                        {renderBadgeIcon(badge.icon)}
                      </div>
                    ))}
                    {firstPlace.badges.filter(b => b.isUnlocked).length > 5 && (
                      <span className="text-[10px] text-stone-400 font-bold ml-1">
                        +{firstPlace.badges.filter(b => b.isUnlocked).length - 5}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-amber-200 dark:border-stone-800">
                  <button
                    onClick={() => onSelectVolunteer(firstPlace.id)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95"
                  >
                    <span>Buka Portofolio Lengkap</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* 3rd PLACE - BRONZE (Right on desktop) */}
            {thirdPlace && (
              <div 
                className="order-3 bg-white dark:bg-stone-900 rounded-2xl p-5 border-2 border-amber-700/40 dark:border-amber-800/60 shadow-md hover:shadow-lg transition-all flex flex-col justify-between relative group"
              >
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-800 text-amber-100 px-3 py-0.5 rounded-full text-xs font-black flex items-center gap-1 shadow-xs">
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  <span>Peringkat 3 (Perunggu)</span>
                </div>

                <div className="pt-2 text-center space-y-3">
                  <div className="relative inline-block mx-auto">
                    <img
                      src={thirdPlace.avatarUrl}
                      alt={thirdPlace.name}
                      className="w-20 h-20 rounded-full object-cover border-4 border-amber-700/60 shadow-md group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-amber-800 text-amber-100 text-[11px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white dark:border-stone-900">
                      3
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {thirdPlace.name}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-1">
                      {thirdPlace.titleBadge}
                    </p>
                    <div className="flex items-center justify-center gap-1 text-[11px] text-stone-500 mt-1">
                      <MapPin className="w-3 h-3 text-stone-400" />
                      <span>{thirdPlace.city}</span>
                    </div>
                  </div>

                  {/* Level & XP */}
                  <div className="bg-stone-50 dark:bg-stone-800/80 rounded-xl p-3 border border-stone-200 dark:border-stone-700">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-stone-500 dark:text-stone-400 font-medium">Level {thirdPlace.volunteerLevel.currentLevel}</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {thirdPlace.volunteerLevel.xp.toLocaleString('id-ID')} XP
                      </span>
                    </div>
                    <div className="w-full bg-stone-200 dark:bg-stone-700 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${Math.min(100, (thirdPlace.volunteerLevel.xp / thirdPlace.volunteerLevel.nextLevelXp) * 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-stone-400 mt-1">
                      <span>{thirdPlace.volunteerLevel.levelName}</span>
                      <span>Target: {thirdPlace.volunteerLevel.nextLevelXp} XP</span>
                    </div>
                  </div>

                  {/* Badges & Stats */}
                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="bg-stone-100 dark:bg-stone-800 p-2 rounded-lg">
                      <span className="text-stone-400 block text-[10px]">Lencana</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1">
                        <Award className="w-3.5 h-3.5 text-amber-700" />
                        {thirdPlace.badges.filter(b => b.isUnlocked).length} Terbuka
                      </span>
                    </div>
                    <div className="bg-stone-100 dark:bg-stone-800 p-2 rounded-lg">
                      <span className="text-stone-400 block text-[10px]">Jam Khidmat</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-500" />
                        {thirdPlace.stats.totalHours} Jam
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-200 dark:border-stone-800">
                  <button
                    onClick={() => onSelectVolunteer(thirdPlace.id)}
                    className="w-full py-2 px-3 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Buka Portofolio Lengkap</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-stone-900 rounded-2xl p-12 text-center border border-stone-200 dark:border-stone-800">
          <Trophy className="w-12 h-12 text-stone-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-stone-800 dark:text-stone-200">Tidak ada relawan yang cocok dengan kriteria pencarian</h3>
          <p className="text-xs text-stone-500 mt-1">Coba sesuaikan kata kunci pencarian atau ubah filter bidang.</p>
        </div>
      )}

      {/* TOP 4 - 10 LEADERBOARD TABLE / CARD LIST */}
      {runnersUp.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Star className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Daftar Peringkat 4 s/d 10</span>
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Total {top10.length} relawan terbaik
            </span>
          </div>

          <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/80 text-stone-600 dark:text-stone-400 font-semibold uppercase tracking-wider border-b border-stone-200 dark:border-stone-700 text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4 w-16 text-center">Rank</th>
                    <th className="py-3.5 px-4">Relawan</th>
                    <th className="py-3.5 px-4">Level & Pangkat</th>
                    <th className="py-3.5 px-4">Akumulasi XP</th>
                    <th className="py-3.5 px-4 text-center">Lencana Syariah</th>
                    <th className="py-3.5 px-4 text-right">Jam Khidmat</th>
                    <th className="py-3.5 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800 text-stone-800 dark:text-stone-200">
                  {runnersUp.map((volunteer, index) => {
                    const rankNumber = index + 4;
                    const unlockedBadges = volunteer.badges.filter(b => b.isUnlocked);

                    return (
                      <tr 
                        key={volunteer.id}
                        className="hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors group cursor-pointer"
                        onClick={() => onSelectVolunteer(volunteer.id)}
                      >
                        {/* Rank Badge */}
                        <td className="py-4 px-4 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-extrabold text-xs border border-stone-300 dark:border-stone-700 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600 transition-colors">
                            #{rankNumber}
                          </span>
                        </td>

                        {/* Volunteer Name & Identity */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <img
                                src={volunteer.avatarUrl}
                                alt={volunteer.name}
                                className="w-10 h-10 rounded-full object-cover border border-stone-200 dark:border-stone-700"
                              />
                              {volunteer.kycVerified && (
                                <div 
                                  title="Identitas & KYC Terverifikasi"
                                  className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 text-white rounded-full p-0.5 border border-white dark:border-stone-900"
                                >
                                  <ShieldCheck className="w-2.5 h-2.5" />
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-sm text-stone-900 dark:text-stone-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                                <span>{volunteer.name}</span>
                              </div>
                              <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-1">
                                {volunteer.titleBadge}
                              </p>
                              <div className="flex items-center gap-1 text-[11px] text-stone-400 mt-0.5">
                                <MapPin className="w-3 h-3 text-stone-400" />
                                <span>{volunteer.city}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Level & Pangkat */}
                        <td className="py-4 px-4">
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              Level {volunteer.volunteerLevel.currentLevel}
                            </span>
                            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 font-medium">
                              {volunteer.volunteerLevel.levelName}
                            </p>
                          </div>
                        </td>

                        {/* Akumulasi XP */}
                        <td className="py-4 px-4">
                          <div className="space-y-1 max-w-xs">
                            <div className="flex items-center gap-1.5 font-extrabold text-stone-900 dark:text-stone-100">
                              <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              <span className="text-sm">{volunteer.volunteerLevel.xp.toLocaleString('id-ID')}</span>
                              <span className="text-[10px] text-stone-400 font-normal">XP</span>
                            </div>
                            <div className="w-28 bg-stone-200 dark:bg-stone-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-amber-500 h-full rounded-full"
                                style={{ width: `${Math.min(100, (volunteer.volunteerLevel.xp / volunteer.volunteerLevel.nextLevelXp) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Lencana Syariah */}
                        <td className="py-4 px-4 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1">
                              <Award className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                              {unlockedBadges.length} Lencana
                            </span>
                            <div className="flex items-center gap-1 mt-1">
                              {unlockedBadges.slice(0, 3).map(badge => (
                                <div
                                  key={badge.id}
                                  title={`${badge.name}: ${badge.description}`}
                                  className="w-5 h-5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-[10px]"
                                >
                                  {renderBadgeIcon(badge.icon, 'w-2.5 h-2.5')}
                                </div>
                              ))}
                              {unlockedBadges.length > 3 && (
                                <span className="text-[9px] text-stone-400 font-bold">
                                  +{unlockedBadges.length - 3}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Jam Khidmat */}
                        <td className="py-4 px-4 text-right">
                          <div className="font-bold text-stone-900 dark:text-stone-100 text-sm">
                            {volunteer.stats.totalHours} <span className="text-xs text-stone-400 font-normal">Jam</span>
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {volunteer.stats.beneficiariesHelped.toLocaleString('id-ID')} Jiwa Terbantu
                          </div>
                        </td>

                        {/* Aksi Button */}
                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectVolunteer(volunteer.id);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-emerald-600 text-stone-700 hover:text-white dark:bg-stone-800 dark:hover:bg-emerald-600 dark:text-stone-300 dark:hover:text-white text-xs font-semibold transition-colors"
                          >
                            <span>Portofolio</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Syariah Ethics & Rules of Ranking */}
      <div className="bg-stone-100 dark:bg-stone-900/60 rounded-2xl p-5 border border-stone-200 dark:border-stone-800 space-y-3">
        <div className="flex items-center gap-2 text-stone-800 dark:text-stone-200 font-bold text-sm">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Transparansi Algoritma & Nilai Fastabiqul Khairat</span>
        </div>
        <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
          Peringkat ini bukan semata-mata mencari kemasyhuran duniawi, melainkan bentuk apresiasi akuntabilitas dan motivasi ukhuwah relawan.
          Poin XP diperoleh dari:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-stone-600 dark:text-stone-300 pt-1">
          <div className="bg-white dark:bg-stone-800 p-3 rounded-xl border border-stone-200 dark:border-stone-700">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 block mb-1">1. Jam Khidmat Terverifikasi</span>
            <span>Setiap jam pelayanan di posko bencana, medis, atau dapur umum bernilai poin khidmat yang diverifikasi GPS dan koordinator lapangan.</span>
          </div>
          <div className="bg-white dark:bg-stone-800 p-3 rounded-xl border border-stone-200 dark:border-stone-700">
            <span className="font-bold text-amber-600 dark:text-amber-400 block mb-1">2. Kurikulum & Asesmen Syariah</span>
            <span>Menyelesaikan modul kode etik relawan, fiqih kebencanaan, dan standar pertolongan pertama memberikan +150 hingga +300 XP.</span>
          </div>
          <div className="bg-white dark:bg-stone-800 p-3 rounded-xl border border-stone-200 dark:border-stone-700">
            <span className="font-bold text-teal-600 dark:text-teal-400 block mb-1">3. Lencana Syariah Terbuka</span>
            <span>Mendapatkan lencana khusus (Duta Amanah, Husada Ummat, Pejuang Fajar) yang tercatat permanen di profil portofolio relawan.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
