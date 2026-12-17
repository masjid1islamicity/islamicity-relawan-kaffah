import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck,
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  Users,
  Trash2,
  Award,
  AlertTriangle,
  RotateCcw,
  X,
  Save,
  ArrowUpRight,
  ListChecks,
  CheckSquare,
  FileText,
  Printer
} from 'lucide-react';
import {
  Campaign,
  FieldChecklistItem,
  FieldTaskCategory,
  FieldTaskPriority,
  FieldTaskStatus,
  VolunteerFieldTask,
  VolunteerProfile
} from '../types';
import { FIELD_CHECKLIST_TEMPLATES, INITIAL_FIELD_TASKS } from '../data/fieldTasksData';

const STORAGE_KEY = 'islamicity_posko_tasks_v1';

interface VolunteerFieldTasksModuleProps {
  campaigns: Campaign[];
  profiles: VolunteerProfile[];
  currentVolunteer?: VolunteerProfile;
  onAwardTaskXp?: (profileId: string, xpEarned: number, taskTitle: string) => void;
  onNavigateToTracking?: () => void;
}

const PRIORITY_STYLES: Record<FieldTaskPriority, { label: string; textClass: string }> = {
  tinggi: {
    label: 'Prioritas Tinggi',
    textClass: 'text-rose-700 dark:text-rose-400',
  },
  sedang: {
    label: 'Prioritas Sedang',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  reguler: {
    label: 'Reguler',
    textClass: 'text-stone-600 dark:text-stone-400',
  },
};

const STATUS_LABELS: Record<FieldTaskStatus, string> = {
  menunggu: 'Menunggu Shift',
  berlangsung: 'Sedang Berjalan',
  selesai: 'Selesai',
};

export const VolunteerFieldTasksModule: React.FC<VolunteerFieldTasksModuleProps> = ({
  campaigns,
  profiles,
  currentVolunteer,
  onAwardTaskXp,
  onNavigateToTracking,
}) => {
  const [tasks, setTasks] = useState<VolunteerFieldTask[]>(() => {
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
    return INITIAL_FIELD_TASKS;
  });

  const [selectedTaskId, setSelectedTaskId] = useState<string>(tasks[0]?.id || '');
  const [statusFilter, setStatusFilter] = useState<'all' | FieldTaskStatus>('all');
  const [poskoFilter, setPoskoFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Checklist & Handover editing state
  const [newChecklistLabel, setNewChecklistLabel] = useState<string>('');
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState<boolean>(false);

  // Create Task Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDesc, setNewDesc] = useState<string>('');
  const [newPoskoName, setNewPoskoName] = useState<string>('Posko Dapur Berkah Masjid Agung');
  const [newCampaignId, setNewCampaignId] = useState<string>(campaigns[0]?.id || 'camp-1');
  const [newCategory, setNewCategory] = useState<FieldTaskCategory>('jumat_barokah');
  const [newShiftTime, setNewShiftTime] = useState<string>('Shift Pagi · 08:00–12:00 WIB');
  const [newDueDate, setNewDueDate] = useState<string>('Hari Ini');
  const [newAssigneeName, setNewAssigneeName] = useState<string>(
    currentVolunteer?.name || profiles[0]?.name || 'Relawan Posko'
  );
  const [newCoordinatorName, setNewCoordinatorName] = useState<string>('Koordinator Lapangan Islamicity');
  const [newPriority, setNewPriority] = useState<FieldTaskPriority>('tinggi');
  const [newTemplateId, setNewTemplateId] = useState<string>(FIELD_CHECKLIST_TEMPLATES[0].id);
  const [newChecklistLines, setNewChecklistLines] = useState<string>(
    FIELD_CHECKLIST_TEMPLATES[0].items.join('\n')
  );

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage quota errors
    }
  }, [tasks]);

  const uniquePoskos = useMemo(() => {
    return Array.from(new Set(tasks.map((t) => t.poskoName)));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchPosko = poskoFilter === 'all' || t.poskoName === poskoFilter;
      const matchQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.poskoName.toLowerCase().includes(q) ||
        t.assigneeName.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q);
      return matchStatus && matchPosko && matchQuery;
    });
  }, [tasks, statusFilter, poskoFilter, searchQuery]);

  const activeTask = useMemo(() => {
    return (
      tasks.find((t) => t.id === selectedTaskId) ||
      filteredTasks[0] ||
      tasks[0] ||
      null
    );
  }, [tasks, filteredTasks, selectedTaskId]);

  useEffect(() => {
    if (activeTask) {
      setNoteDraft(activeTask.handoverNotes || '');
      setNoteSavedFeedback(false);
    }
  }, [activeTask?.id]);

  // Aggregate KPI Metrics
  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'selesai').length;
    const totalChecklistItems = tasks.reduce((acc, t) => acc + t.checklist.length, 0);
    const completedChecklistItems = tasks.reduce(
      (acc, t) => acc + t.checklist.filter((c) => c.completed).length,
      0
    );
    const claimedXp = tasks.reduce((acc, t) => acc + (t.xpClaimed ? t.xpReward : 0), 0);
    const availableXp = tasks.reduce((acc, t) => acc + (t.xpClaimed ? 0 : t.xpReward), 0);

    return {
      totalTasks,
      completedTasks,
      totalChecklistItems,
      completedChecklistItems,
      checklistPct:
        totalChecklistItems > 0
          ? Math.round((completedChecklistItems / totalChecklistItems) * 100)
          : 0,
      claimedXp,
      availableXp,
    };
  }, [tasks]);

  const activeVolunteerName = currentVolunteer?.name || profiles[0]?.name || 'Relawan Posko';
  const activeVolunteerId = currentVolunteer?.id || profiles[0]?.id || 'vol-1';

  const handleToggleChecklistItem = (taskId: string, itemId: string) => {
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;

        const updatedChecklist = task.checklist.map((item) => {
          if (item.id !== itemId) return item;
          const nextCompleted = !item.completed;
          return {
            ...item,
            completed: nextCompleted,
            completedAt: nextCompleted ? nowTime : undefined,
            completedBy: nextCompleted ? activeVolunteerName.split(',')[0] : undefined,
          };
        });

        const doneCount = updatedChecklist.filter((c) => c.completed).length;
        let nextStatus: FieldTaskStatus = task.status;
        if (updatedChecklist.length > 0 && doneCount === updatedChecklist.length) {
          nextStatus = 'selesai';
        } else if (doneCount > 0) {
          nextStatus = 'berlangsung';
        } else {
          nextStatus = 'menunggu';
        }

        return {
          ...task,
          checklist: updatedChecklist,
          status: nextStatus,
          updatedAt: `Diperbarui · ${nowTime}`,
        };
      })
    );
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !newChecklistLabel.trim()) return;

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const newItem: FieldChecklistItem = {
      id: `chk-${Date.now()}`,
      label: newChecklistLabel.trim(),
      completed: false,
    };

    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== activeTask.id) return t;
        const nextChecklist = [...t.checklist, newItem];
        return {
          ...t,
          checklist: nextChecklist,
          status: t.status === 'selesai' ? 'berlangsung' : t.status,
          updatedAt: `Diperbarui · ${nowTime}`,
        };
      })
    );
    setNewChecklistLabel('');
  };

  const handleRemoveChecklistItem = (taskId: string, itemId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const updated = t.checklist.filter((c) => c.id !== itemId);
        const doneCount = updated.filter((c) => c.completed).length;
        const nextStatus: FieldTaskStatus =
          updated.length > 0 && doneCount === updated.length
            ? 'selesai'
            : doneCount > 0
            ? 'berlangsung'
            : 'menunggu';
        return {
          ...t,
          checklist: updated,
          status: nextStatus,
        };
      })
    );
  };

  const handleChangeTaskStatus = (taskId: string, status: FieldTaskStatus) => {
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status, updatedAt: `Status diubah · ${nowTime}` } : t))
    );
  };

  const handleSaveHandoverNote = () => {
    if (!activeTask) return;
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    setTasks((prev) =>
      prev.map((t) =>
        t.id === activeTask.id
          ? { ...t, handoverNotes: noteDraft.trim(), updatedAt: `Catatan disimpan · ${nowTime}` }
          : t
      )
    );
    setNoteSavedFeedback(true);
    setTimeout(() => setNoteSavedFeedback(false), 2000);
  };

  const handleClaimTaskXp = (task: VolunteerFieldTask) => {
    if (task.xpClaimed || task.status !== 'selesai') return;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, xpClaimed: true } : t))
    );
    onAwardTaskXp?.(activeVolunteerId, task.xpReward, task.title);
  };

  const handleTemplateSelect = (templateId: string) => {
    setNewTemplateId(templateId);
    const tpl = FIELD_CHECKLIST_TEMPLATES.find((t) => t.id === templateId);
    if (tpl) {
      setNewCategory(tpl.category);
      setNewChecklistLines(tpl.items.join('\n'));
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const categoryLabelMap: Record<FieldTaskCategory, string> = {
      logistik: 'Logistik & Siaga Bencana',
      distribusi: 'Distribusi Bantuan',
      medis: 'Kesehatan & Medis',
      dapur_umum: 'Dapur Umum Lapangan',
      pelaporan: 'Audit & Pelaporan Lapangan',
      jumat_barokah: 'Jum’at Barokah & Pangan',
    };

    const parsedChecklist: FieldChecklistItem[] = newChecklistLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((label, idx) => ({
        id: `chk-${Date.now()}-${idx}`,
        label,
        completed: false,
      }));

    const created: VolunteerFieldTask = {
      id: `task-posko-${Date.now()}`,
      title: newTitle.trim(),
      description:
        newDesc.trim() ||
        'Tugas koordinasi lapangan posko sosial Islamicity sesuai SOP amanah relawan.',
      poskoName: newPoskoName.trim() || 'Posko Sosial Islamicity',
      campaignId: newCampaignId,
      category: newCategory,
      categoryLabel: categoryLabelMap[newCategory],
      shiftTime: newShiftTime.trim() || 'Shift Pagi · 08:00–12:00 WIB',
      dueDate: newDueDate.trim() || 'Hari Ini',
      assigneeName: newAssigneeName.trim() || activeVolunteerName,
      assigneeId: activeVolunteerId,
      coordinatorName: newCoordinatorName.trim() || 'Koordinator Posko',
      priority: newPriority,
      status: 'menunggu',
      xpReward: newPriority === 'tinggi' ? 200 : newPriority === 'sedang' ? 150 : 120,
      xpClaimed: false,
      checklist:
        parsedChecklist.length > 0
          ? parsedChecklist
          : [
              {
                id: `chk-${Date.now()}-0`,
                label: 'Briefing shift & verifikasi kelengkapan perlengkapan posko',
                completed: false,
              },
            ],
      handoverNotes: 'Belum ada catatan serah terima shift.',
      updatedAt: 'Baru ditambahkan',
    };

    setTasks((prev) => [created, ...prev]);
    setSelectedTaskId(created.id);
    setStatusFilter('all');
    setPoskoFilter('all');
    setIsCreateModalOpen(false);
    setNewTitle('');
    setNewDesc('');
  };

  const handleResetDefaults = () => {
    setTasks(INITIAL_FIELD_TASKS);
    setSelectedTaskId(INITIAL_FIELD_TASKS[0].id);
    setStatusFilter('all');
    setPoskoFilter('all');
    setSearchQuery('');
  };

  const activeChecklistDone = activeTask
    ? activeTask.checklist.filter((c) => c.completed).length
    : 0;
  const activeChecklistTotal = activeTask ? activeTask.checklist.length : 0;
  const activeChecklistPct =
    activeChecklistTotal > 0 ? Math.round((activeChecklistDone / activeChecklistTotal) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Command Header */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span>Manajemen Tugas Harian & Checklist Posko Sosial</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              Koordinasi Operasional Lapangan Relawan
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl leading-relaxed">
              Kelola daftar tugas harian per shift posko, pantau progres checklist SOP lapangan secara real-time, catat serah terima antar shift, dan klaim poin XP setelah misi tuntas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              title="Cetak daftar tugas & checklist shift untuk briefing posko"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Shift</span>
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              title="Kembalikan data contoh posko"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Contoh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Tugas Posko</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 mb-1.5">
            <span className="font-semibold">Total Tugas Posko</span>
            <ListChecks className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {stats.totalTasks} Tugas
          </div>
          <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
            Tersebar di {uniquePoskos.length} posko aktif
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 mb-1.5">
            <span className="font-semibold">Checklist Lapangan</span>
            <CheckSquare className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="text-2xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums">
            {stats.completedChecklistItems} / {stats.totalChecklistItems}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
            {stats.checklistPct}% item SOP terpenuhi
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 mb-1.5">
            <span className="font-semibold">Misi Selesai Penuh</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {stats.completedTasks} / {stats.totalTasks}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
            Siap verifikasi koordinator
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 mb-1.5">
            <span className="font-semibold">XP Lapangan Posko</span>
            <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
            +{stats.claimedXp} XP
          </div>
          <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
            Tersedia +{stats.availableXp} XP dari tugas aktif
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-stone-100 dark:bg-stone-800 rounded-lg text-xs font-medium">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'menunggu', label: 'Menunggu' },
                { id: 'berlangsung', label: 'Berjalan' },
                { id: 'selesai', label: 'Selesai' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 font-semibold shadow-2xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={poskoFilter}
            onChange={(e) => setPoskoFilter(e.target.value)}
            aria-label="Filter berdasarkan posko"
            className="text-xs px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
          >
            <option value="all">Semua Posko ({uniquePoskos.length})</option>
            {uniquePoskos.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tugas, posko, atau relawan..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Master-Detail Workspace: Task Queue (Left) + Active Checklist & Handover (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Task List */}
        <div className="lg:col-span-7 space-y-3">
          {filteredTasks.length === 0 ? (
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                Tidak ada tugas posko yang sesuai dengan filter.
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Ubah filter status/posko atau tambahkan tugas lapangan baru untuk shift hari ini.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setPoskoFilter('all');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
              >
                Tampilkan Semua Tugas
              </button>
            </div>
          ) : (
            filteredTasks.map((task) => {
              const doneCount = task.checklist.filter((c) => c.completed).length;
              const totalCount = task.checklist.length;
              const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
              const isSelected = activeTask?.id === task.id;
              const priorityInfo = PRIORITY_STYLES[task.priority];

              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  className={`rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-600 dark:border-emerald-500 shadow-xs'
                      : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                  }`}
                >
                  {/* Quiet Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {task.categoryLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${priorityInfo.textClass}`}>
                        {priorityInfo.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{task.dueDate}</span>
                    </div>

                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        task.status === 'selesai'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : task.status === 'berlangsung'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {STATUS_LABELS[task.status]}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 leading-snug">
                    {task.title}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 line-clamp-2 leading-relaxed">
                    {task.description}
                  </p>

                  {/* Location & Assignee Meta */}
                  <div className="mt-3 pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate max-w-[200px]">{task.poskoName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>{task.assigneeName.split(',')[0]}</span>
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span>+{task.xpReward} XP {task.xpClaimed ? '(Diklaim)' : ''}</span>
                    </span>
                  </div>

                  {/* Checklist Progress Bar */}
                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-600 dark:text-stone-300 font-medium">
                        Progres Checklist Lapangan
                      </span>
                      <span className="font-mono font-semibold text-stone-800 dark:text-stone-200 tabular-nums">
                        {doneCount}/{totalCount} langkah ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          pct === 100 ? 'bg-emerald-600' : 'bg-teal-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Active Task Checklist & Handover Panel */}
        <div className="lg:col-span-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs lg:sticky lg:top-24 space-y-5">
          {activeTask ? (
            <>
              {/* Panel Header */}
              <div className="space-y-2 pb-4 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Checklist Aktif
                  </span>
                  <span className="tabular-nums">{activeTask.updatedAt}</span>
                </div>
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 leading-snug">
                  {activeTask.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-stone-400" />
                    {activeTask.shiftTime}
                  </span>
                  <span>·</span>
                  <span>Koordinator: {activeTask.coordinatorName}</span>
                </div>

                {/* Status Quick Switcher */}
                <div className="pt-2 flex items-center gap-1.5">
                  {(['menunggu', 'berlangsung', 'selesai'] as FieldTaskStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleChangeTaskStatus(activeTask.id, st)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        activeTask.status === st
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                      }`}
                    >
                      {STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Checklist Progress & Claim XP Banner */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-800 dark:text-stone-200">
                    Daftar Ceklis Kegiatan ({activeChecklistDone}/{activeChecklistTotal})
                  </span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {activeChecklistPct}%
                  </span>
                </div>
                <div className="w-full h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                    style={{ width: `${activeChecklistPct}%` }}
                  />
                </div>
              </div>

              {/* Checklist Items */}
              <div className="divide-y divide-stone-100 dark:divide-stone-800 max-h-72 overflow-y-auto pr-1">
                {activeTask.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-start justify-between gap-2 group"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleChecklistItem(activeTask.id, item.id)}
                      className="flex items-start gap-2.5 text-left flex-1 cursor-pointer"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4.5 h-4.5 text-stone-300 dark:text-stone-600 hover:text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-xs leading-relaxed ${
                            item.completed
                              ? 'line-through text-stone-400 dark:text-stone-500'
                              : 'text-stone-800 dark:text-stone-200 font-medium'
                          }`}
                        >
                          {item.label}
                        </div>
                        {item.completed && (item.completedAt || item.completedBy) && (
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                            Dicentang {item.completedBy || 'Relawan'} · {item.completedAt}
                          </div>
                        )}
                      </div>
                    </button>

                    {activeTask.checklist.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistItem(activeTask.id, item.id)}
                        title="Hapus item checklist"
                        aria-label="Hapus item checklist"
                        className="p-1 rounded text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add New Checklist Item */}
              <form onSubmit={handleAddChecklistItem} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newChecklistLabel}
                  onChange={(e) => setNewChecklistLabel(e.target.value)}
                  placeholder="Tambah langkah ceklis lapangan..."
                  className="flex-1 px-3 py-2 text-xs rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  disabled={!newChecklistLabel.trim()}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-stone-900 dark:bg-stone-700 hover:bg-stone-800 dark:hover:bg-stone-600 disabled:opacity-40 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  + Tambah
                </button>
              </form>

              {/* Claim XP Action when Selesai */}
              {activeTask.status === 'selesai' && (
                <div className="pt-3 border-t border-stone-200 dark:border-stone-800">
                  {activeTask.xpClaimed ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Poin +{activeTask.xpReward} XP telah ditambahkan ke profil relawan Anda.</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleClaimTaskXp(activeTask)}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Award className="w-4 h-4" />
                      <span>Selesai & Klaim +{activeTask.xpReward} XP Relawan</span>
                    </button>
                  )}
                </div>
              )}

              {/* Handover Notes Section */}
              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="posko-handover-notes"
                    className="text-xs font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Catatan Serah Terima Shift Posko</span>
                  </label>
                  {noteSavedFeedback && (
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Tersimpan
                    </span>
                  )}
                </div>
                <textarea
                  id="posko-handover-notes"
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Tulis kondisi stok, akses rute, atau catatan untuk relawan shift berikutnya..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                />
                <div className="flex items-center justify-between gap-2">
                  {onNavigateToTracking ? (
                    <button
                      type="button"
                      onClick={onNavigateToTracking}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      <span>Unggah Bukti ke Ledger</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    onClick={handleSaveHandoverNote}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Catatan</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-xs text-stone-500 dark:text-stone-400">
              Pilih salah satu tugas posko di sebelah kiri untuk membuka checklist lapangan.
            </div>
          )}
        </div>
      </div>

      {/* Create New Field Task Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-stone-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-stone-200 dark:border-stone-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  Tambah Tugas Harian Posko Sosial
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Gunakan template SOP atau susun checklist kegiatan lapangan khusus shift.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Tutup modal tugas"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                  Judul Tugas Lapangan
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Distribusi 500 Paket Sembako & Air Bersih Posko Timur"
                  className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Nama Posko / Lokasi
                  </label>
                  <input
                    type="text"
                    required
                    value={newPoskoName}
                    onChange={(e) => setNewPoskoName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Program Terkait
                  </label>
                  <select
                    value={newCampaignId}
                    onChange={(e) => setNewCampaignId(e.target.value)}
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Template SOP
                  </label>
                  <select
                    value={newTemplateId}
                    onChange={(e) => handleTemplateSelect(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  >
                    {FIELD_CHECKLIST_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Prioritas
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as FieldTaskPriority)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  >
                    <option value="tinggi">Tinggi (+200 XP)</option>
                    <option value="sedang">Sedang (+150 XP)</option>
                    <option value="reguler">Reguler (+120 XP)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Jadwal / Shift
                  </label>
                  <input
                    type="text"
                    value={newShiftTime}
                    onChange={(e) => setNewShiftTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Relawan Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={newAssigneeName}
                    onChange={(e) => setNewAssigneeName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                    Koordinator Posko / Saksi
                  </label>
                  <input
                    type="text"
                    value={newCoordinatorName}
                    onChange={(e) => setNewCoordinatorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                  Deskripsi Singkat Misi
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Ringkasan target & sasaran mustahik di lokasi posko"
                  className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-200 mb-1">
                  Daftar Checklist Kegiatan (1 baris per langkah)
                </label>
                <textarea
                  rows={4}
                  value={newChecklistLines}
                  onChange={(e) => setNewChecklistLines(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600 leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-lg font-semibold text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg font-semibold text-white bg-emerald-700 hover:bg-emerald-600 cursor-pointer"
                >
                  Simpan Tugas & Checklist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
