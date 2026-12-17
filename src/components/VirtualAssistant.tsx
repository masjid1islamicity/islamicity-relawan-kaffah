import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Bot,
  X,
  Send,
  RotateCcw,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  ArrowUpRight,
  Square,
  AlertCircle,
  MessageSquareText,
  Calculator,
  HeartHandshake,
  GraduationCap,
  MapPin,
  Sunrise
} from 'lucide-react';
import { Campaign, ImpactMilestone, VolunteerProfile, VolunteerRole } from '../types';

export interface VirtualAssistantProps {
  activeTab: string;
  campaigns: Campaign[];
  volunteerRoles: VolunteerRole[];
  milestones: ImpactMilestone[];
  currentVolunteer?: VolunteerProfile;
  onNavigateTab: (tab: string) => void;
  onOpenZakatCalculator: () => void;
  onOpenQuickDonate: () => void;
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
}

interface ParsedAction {
  target: string;
  label: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
  isStreaming?: boolean;
}

interface QuickPrompt {
  id: string;
  label: string;
  prompt: string;
  icon: React.ReactNode;
}

const QUICK_PROMPTS: QuickPrompt[] = [
  {
    id: 'qp-1',
    label: 'Program prioritas hari ini',
    prompt: 'Rekomendasikan program penyaluran prioritas di Islamicity Relawan hari ini, termasuk Program Jum\'at Barokah.',
    icon: <HeartHandshake className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
  },
  {
    id: 'qp-2',
    label: 'Simulasi hitung zakat maal',
    prompt: 'Bantu saya menghitung zakat maal jika saya memiliki tabungan emas & dana mengendap setara Rp 120.000.000 selama 1 tahun.',
    icon: <Calculator className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />,
  },
  {
    id: 'qp-3',
    label: 'Formasi relawan tersedia',
    prompt: 'Posisi relawan apa saja yang masih membutuhkan kuota saat ini dan apa saja syarat utamanya?',
    icon: <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
  },
  {
    id: 'qp-4',
    label: 'Cara naik level & XP relawan',
    prompt: 'Bagaimana cara mendapatkan poin XP, lencana syariah, dan naik peringkat di Leaderboard Relawan?',
    icon: <GraduationCap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />,
  },
  {
    id: 'qp-5',
    label: 'Keutamaan & jadwal Sedekah Subuh',
    prompt: 'Jelaskan fitur Sedekah Subuh dan pengingat fajar di aplikasi ini.',
    icon: <Sunrise className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />,
  },
];

function extractActionsAndCleanText(raw: string, isStreaming?: boolean): { cleanText: string; actions: ParsedAction[] } {
  const actions: ParsedAction[] = [];
  const navRegex = /\[NAV:([^|\]]+)\|([^\]]+)\]/g;

  let textToProcess = raw;
  // Hide incomplete trailing [NAV:... while streaming so raw syntax does not flicker
  if (isStreaming) {
    const partialIdx = textToProcess.lastIndexOf('[NAV:');
    if (partialIdx !== -1 && textToProcess.indexOf(']', partialIdx) === -1) {
      textToProcess = textToProcess.slice(0, partialIdx);
    }
  }

  const cleanText = textToProcess
    .replace(navRegex, (_match, target: string, label: string) => {
      const cleanTarget = target.trim();
      const cleanLabel = label.trim();
      if (cleanTarget && cleanLabel && !actions.some((a) => a.target === cleanTarget)) {
        actions.push({ target: cleanTarget, label: cleanLabel });
      }
      return '';
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { cleanText, actions: actions.slice(0, 3) };
}

function renderInlineBold(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-stone-900 dark:text-stone-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMessageContent({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listItems) return;
    if (listItems.ordered) {
      blocks.push(
        <ol key={`${keyPrefix}-ol`} className="list-decimal pl-4 space-y-1 my-1.5 text-[13px] leading-relaxed">
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`${keyPrefix}-ul`} className="list-disc pl-4 space-y-1 my-1.5 text-[13px] leading-relaxed">
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${index}`);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);

    if (bulletMatch) {
      if (listItems && listItems.ordered) flushList(`switch-${index}`);
      if (!listItems) listItems = { ordered: false, items: [] };
      listItems.items.push(bulletMatch[1]);
      return;
    }

    if (orderedMatch) {
      if (listItems && !listItems.ordered) flushList(`switch-${index}`);
      if (!listItems) listItems = { ordered: true, items: [] };
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(`para-${index}`);

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <p key={`h-${index}`} className="font-semibold text-[13px] text-stone-900 dark:text-stone-100 mt-2 mb-1">
          {renderInlineBold(headingMatch[1])}
        </p>
      );
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className="text-[13px] leading-relaxed my-1">
        {renderInlineBold(line)}
      </p>
    );
  });

  flushList('end');

  return <div className="space-y-0.5">{blocks}</div>;
}

export const VirtualAssistant: React.FC<VirtualAssistantProps> = ({
  activeTab,
  campaigns,
  volunteerRoles,
  milestones,
  currentVolunteer,
  onNavigateTab,
  onOpenZakatCalculator,
  onOpenQuickDonate,
  externalOpen,
  onExternalOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = externalOpen !== undefined ? externalOpen : internalOpen;
  const setIsOpen = (val: boolean) => {
    setInternalOpen(val);
    onExternalOpenChange?.(val);
  };

  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `va-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: 'Assalamu’alaikum warahmatullahi wabarakatuh. Saya **Asisten Amanah**, siap membantu Anda memilih program penyaluran, menghitung zakat syariah, mencari formasi relawan aktif, atau memantau transparansi penyaluran dana.',
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const platformContext = useMemo(
    () => ({
      activeTab,
      volunteerName: currentVolunteer?.name,
      volunteerLevel: currentVolunteer?.volunteerLevel.levelName,
      volunteerXp: currentVolunteer?.volunteerLevel.xp,
      volunteerBadgesCount: currentVolunteer?.badges.length,
      campaigns: campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        categoryLabel: c.categoryLabel,
        currentAmount: c.currentAmount,
        targetAmount: c.targetAmount,
        location: c.location,
        status: c.status,
        beneficiariesReached: c.beneficiariesReached,
        beneficiariesTarget: c.beneficiariesTarget,
      })),
      roles: volunteerRoles.map((r) => ({
        id: r.id,
        roleTitle: r.roleTitle,
        location: r.location,
        slotsNeeded: r.slotsNeeded,
        slotsFilled: r.slotsFilled,
        timeCommitment: r.timeCommitment,
      })),
      recentMilestones: milestones.slice(0, 5).map((m) => ({
        title: m.title,
        location: m.location,
        stage: m.stage,
        beneficiariesCount: m.beneficiariesCount,
        receiptNumber: m.receiptNumber,
      })),
    }),
    [activeTab, campaigns, volunteerRoles, milestones, currentVolunteer]
  );

  const handleActionClick = (target: string) => {
    if (target === 'modal:zakat-calculator') {
      onOpenZakatCalculator();
      return;
    }
    if (target === 'modal:quick-donate') {
      onOpenQuickDonate();
      return;
    }
    onNavigateTab(target);
  };

  const handleCopyText = async (id: string, rawText: string) => {
    const { cleanText } = extractActionsAndCleanText(rawText);
    try {
      await navigator.clipboard.writeText(cleanText);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  };

  const handleResetChat = async () => {
    handleStopGeneration();
    const oldSessionId = sessionId;
    const nextSessionId = `va-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setSessionId(nextSessionId);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: 'Percakapan telah direset. Silakan ajukan pertanyaan seputar program penyaluran, zakat, kurikukum relawan, atau pelacakan dana.',
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    try {
      await fetch('/api/assistant/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: oldSessionId }),
      });
    } catch {
      // Ignore reset cleanup errors
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? inputValue).trim();
    if (!trimmed || isLoading) return;

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: nowTime,
    };

    const assistantMsgId = `asst-${Date.now() + 1}`;
    const placeholderAssistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      timestamp: nowTime,
      isStreaming: true,
    };

    const priorHistory = messages
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        text: extractActionsAndCleanText(m.text).cleanText,
      }));

    if (!textOverride) {
      setInputValue('');
    }

    setMessages((prev) => [...prev, userMsg, placeholderAssistantMsg]);
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          sessionId,
          history: priorHistory,
          context: platformContext,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errMessage = 'Terjadi kendala saat menghubungi layanan asisten.';
        try {
          const errJson = await response.json();
          if (errJson?.error) errMessage = errJson.error;
        } catch {
          // keep default message
        }
        throw new Error(errMessage);
      }

      if (!response.body) {
        throw new Error('Respons streaming tidak tersedia dari server.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let sseBuffer = '';
      let currentEvent = '';
      let accumulatedText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split('\n');
        sseBuffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trimEnd();
          if (!line) {
            currentEvent = '';
            continue;
          }
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
            continue;
          }
          if (line.startsWith('data:')) {
            const rawJson = line.slice(5).trim();
            if (!rawJson) continue;
            try {
              const payload = JSON.parse(rawJson);
              if (currentEvent === 'delta' && typeof payload.text === 'string') {
                accumulatedText += payload.text;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId ? { ...m, text: accumulatedText } : m
                  )
                );
              } else if (currentEvent === 'error' && payload.error) {
                throw new Error(payload.error);
              }
            } catch (parseErr) {
              if (currentEvent === 'error' && parseErr instanceof Error) {
                throw parseErr;
              }
            }
          }
        }
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                text:
                  accumulatedText.trim().length > 0
                    ? accumulatedText
                    : 'Maaf, tidak ada respons teks yang diterima. Silakan coba ulangi pertanyaan Anda.',
                isStreaming: false,
              }
            : m
        )
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: m.text || 'Generasi jawaban dihentikan.',
                  isStreaming: false,
                }
              : m
          )
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Gagal terhubung ke Asisten Amanah.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: msg,
                  isError: true,
                  isStreaming: false,
                }
              : m
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const showQuickStarters = messages.length <= 2 && !isLoading;

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Buka Virtual Assistant Islamicity Relawan"
            className="flex items-center gap-2.5 h-12 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white border border-emerald-600/50 shadow-lg transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquareText className="w-5 h-5 text-emerald-100 shrink-0" />
            <span className="text-sm font-semibold">Asisten Amanah</span>
          </button>
        </div>
      )}

      {/* Assistant Drawer Panel */}
      {isOpen && (
        <section
          aria-label="Panel Virtual Assistant Islamicity Relawan"
          className={`fixed z-50 flex flex-col bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden transition-all duration-200 ${
            isExpanded
              ? 'inset-3 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[620px] sm:h-[680px] sm:max-h-[86vh]'
              : 'bottom-3 right-3 left-3 sm:left-auto sm:bottom-6 sm:right-6 sm:w-[420px] h-[560px] max-h-[82vh]'
          }`}
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-3 px-4 py-3 bg-stone-50 dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-800 dark:bg-emerald-700 text-white flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                  Asisten Amanah
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400 truncate">
                  <span className="truncate">
                    {currentVolunteer ? currentVolunteer.name : 'Panduan Relawan & Zakat'}
                  </span>
                  {currentVolunteer && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {currentVolunteer.volunteerLevel.xp} XP
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title="Reset percakapan"
                aria-label="Reset percakapan"
                className="p-2 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? 'Kecilkan panel' : 'Perbesar panel'}
                aria-label={isExpanded ? 'Kecilkan panel' : 'Perbesar panel'}
                className="hidden sm:inline-flex p-2 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup asisten"
                aria-label="Tutup asisten"
                className="p-2 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Messages Stream Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-white dark:bg-stone-900">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const { cleanText, actions } = isUser
                ? { cleanText: msg.text, actions: [] }
                : extractActionsAndCleanText(msg.text, msg.isStreaming);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                      isUser
                        ? 'bg-emerald-800 dark:bg-emerald-700 text-white'
                        : msg.isError
                        ? 'bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-900/60'
                        : 'bg-stone-100 dark:bg-stone-800/80 text-stone-800 dark:text-stone-200 border border-stone-200/80 dark:border-stone-700/60'
                    }`}
                  >
                    {msg.isError && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300 mb-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Kendala Koneksi Asisten</span>
                      </div>
                    )}

                    {isUser ? (
                      <p className="text-[13px] leading-relaxed whitespace-pre-wrap">{cleanText}</p>
                    ) : cleanText ? (
                      <FormattedMessageContent text={cleanText} />
                    ) : msg.isStreaming ? (
                      <div className="flex items-center gap-2 py-1 text-xs text-stone-500 dark:text-stone-400">
                        <span>Menyusun jawaban...</span>
                      </div>
                    ) : null}

                    {/* Action Shortcut Buttons parsed from assistant response */}
                    {!isUser && !msg.isStreaming && actions.length > 0 && (
                      <div className="mt-2.5 pt-2.5 border-t border-stone-200 dark:border-stone-700 flex flex-wrap gap-1.5">
                        {actions.map((act) => (
                          <button
                            key={act.target}
                            type="button"
                            onClick={() => handleActionClick(act.target)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>{act.label}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quiet Timestamp & Copy Meta */}
                  <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-stone-400 dark:text-stone-500 tabular-nums">
                    <span>{msg.timestamp}</span>
                    {!isUser && !msg.isStreaming && !msg.isError && cleanText && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 hover:text-stone-700 dark:hover:text-stone-300 transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span>Disalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Quick Starter Suggestions */}
            {showQuickStarters && (
              <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
                <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-2">
                  Topik Cepat untuk Memulai
                </p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp.id}
                      type="button"
                      onClick={() => sendMessage(qp.prompt)}
                      className="flex items-center justify-between gap-2 w-full text-left px-3 py-2 rounded-xl text-xs font-medium bg-stone-50 dark:bg-stone-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-800 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {qp.icon}
                        <span className="truncate">{qp.label}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input Composer */}
          <div className="p-3 bg-stone-50 dark:bg-stone-950 border-t border-stone-200 dark:border-stone-800 shrink-0">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Tanya soal zakat, program Jum'at Barokah, atau tugas relawan..."
                className="flex-1 resize-none max-h-28 min-h-[42px] px-3 py-2.5 text-sm rounded-xl bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500"
              />
              {isLoading ? (
                <button
                  type="button"
                  onClick={handleStopGeneration}
                  title="Hentikan jawaban"
                  aria-label="Hentikan jawaban"
                  className="h-[42px] px-3.5 rounded-xl bg-stone-800 hover:bg-stone-700 dark:bg-stone-700 dark:hover:bg-stone-600 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={!inputValue.trim()}
                  title="Kirim pesan"
                  aria-label="Kirim pesan"
                  className="h-[42px] px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
};
