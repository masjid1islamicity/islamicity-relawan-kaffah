import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client using Interactions API
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Server-side session map storing verified previous_interaction_id per chat session
const sessionInteractionMap = new Map<string, string>();

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface PlatformContextPayload {
  activeTab?: string;
  volunteerName?: string;
  volunteerLevel?: string;
  volunteerXp?: number;
  volunteerBadgesCount?: number;
  campaigns?: Array<{
    id: string;
    title: string;
    categoryLabel: string;
    currentAmount: number;
    targetAmount: number;
    location: string;
    status: string;
    beneficiariesReached: number;
    beneficiariesTarget: number;
  }>;
  roles?: Array<{
    id: string;
    roleTitle: string;
    location: string;
    slotsNeeded: number;
    slotsFilled: number;
    timeCommitment: string;
  }>;
  recentMilestones?: Array<{
    title: string;
    location: string;
    stage: string;
    beneficiariesCount: number;
    receiptNumber: string;
  }>;
}

function buildSystemInstruction(context?: PlatformContextPayload): string {
  const campaignsSummary = (context?.campaigns ?? [])
    .slice(0, 8)
    .map((c) => {
      const pct = c.targetAmount > 0 ? Math.round((c.currentAmount / c.targetAmount) * 100) : 0;
      return `- [${c.categoryLabel}] ${c.title} | Lokasi: ${c.location} | Terkumpul: Rp ${c.currentAmount.toLocaleString('id-ID')} dari Rp ${c.targetAmount.toLocaleString('id-ID')} (${pct}%) | Penerima manfaat: ${c.beneficiariesReached}/${c.beneficiariesTarget} jiwa | Status: ${c.status}`;
    })
    .join('\n');

  const rolesSummary = (context?.roles ?? [])
    .slice(0, 8)
    .map((r) => {
      const openSlots = Math.max(0, r.slotsNeeded - r.slotsFilled);
      return `- ${r.roleTitle} | Lokasi: ${r.location} | Kuota tersisa: ${openSlots} dari ${r.slotsNeeded} relawan | Jadwal: ${r.timeCommitment}`;
    })
    .join('\n');

  const milestonesSummary = (context?.recentMilestones ?? [])
    .slice(0, 5)
    .map(
      (m) =>
        `- ${m.title} (${m.location}) | Tahap: ${m.stage} | Penerima: ${m.beneficiariesCount} jiwa | Resi: ${m.receiptNumber}`
    )
    .join('\n');

  const volunteerLine = context?.volunteerName
    ? `Pengguna aktif saat ini: ${context.volunteerName} (${context.volunteerLevel || 'Relawan'}, ${context.volunteerXp ?? 0} XP, ${context.volunteerBadgesCount ?? 0} lencana). Halaman aktif: ${context.activeTab || 'campaigns'}.`
    : `Halaman aktif saat ini: ${context?.activeTab || 'campaigns'}.`;

  return `Anda adalah "Asisten Amanah", asisten virtual resmi untuk platform **Islamicity Relawan** — ekosistem inisiatif sosial, kerelawanan, dan zakat digital transparan berbasis nilai Islam (Amanah, Fathonah, Tabligh, Shiddiq).

PERAN & GAYA KOMUNIKASI:
- Jawab dengan Bahasa Indonesia yang hangat, santun, ringkas, terstruktur, dan solutif (awali atau sisipkan sapaan Islami yang natural jika relevan, tanpa bertele-tele).
- Selalu dasarkan informasi program, kuota relawan, dan milestone penyaluran pada data nyata platform di bawah ini. Jika sesuatu tidak ada di data, sampaikan dengan jujur dan arahkan ke fitur terkait di platform.
- Anda bisa membantu:
  1. Merekomendasikan program donasi/wakaf/zakat/Jum'at Barokah sesuai minat donatur.
  2. Menghitung perkiraan Zakat Maal (2,5% jika harta mencapai nisab 85 gram emas dan haul 1 tahun), Zakat Penghasilan (2,5%), Zakat Fitrah, serta menjelaskan Sedekah Subuh & Wakaf.
  3. Menyarankan posisi relawan yang sesuai keahlian & jadwal, serta menjelaskan sistem Kurikulum Relawan berjenjang (+XP & Lencana), Tugas & Checklist Posko, Absensi Relawan Posko (Geolokasi GPS & QR-Code untuk rekap jam bakti sosial), Penjadwalan Kurir Jemput Zakat Door-to-Door berbasis peta rute interaktif, Kalender Sosial & Hijriyah (Ramadhan, Hari Besar Islam, dan Jadwal Puasa Sunnah), Pusat SDGs Cerdas Berdaya (penyelarasan SDGs & Maqashid Syariah), dan Leaderboard Top 10.
  4. Menjelaskan transparansi audit PSAK 109, kepatuhan BAZNAS, verifikasi GPS pada Peta Dampak (ImpactMap), dan resi pelacakan real-time.
- Untuk perhitungan zakat atau angka keuangan, tampilkan langkah hitung singkat dan jelas.

KONTEKS PENGGUNA SAAT INI:
${volunteerLine}

PROGRAM PENYALURAN AKTIF:
${campaignsSummary || '(Data program belum dimuat)'}

FORMASI RELAWAN TERBUKA:
${rolesSummary || '(Data formasi relawan belum dimuat)'}

JEJAK PENYALURAN TERBARU (LEDGER REAL-TIME):
${milestonesSummary || '(Data milestone belum dimuat)'}

AKSI NAVIGASI CEPAT (OPSIONAL):
Jika jawaban Anda paling tepat ditindaklanjuti dengan membuka salah satu fitur/halaman platform, Anda boleh menambahkan maksimal 2 baris tag aksi di bagian paling akhir jawaban dengan format persis berikut:
[NAV:campaigns|Lihat Program & Relawan]
[NAV:tracking|Buka Pelacakan & Peta Dampak]
[NAV:zakat|Buka Hub Zakat & Donasi]
[NAV:jemput-zakat|Buka Kurir Jemput Zakat]
[NAV:sedekah-subuh|Buka Modul Sedekah Subuh]
[NAV:kurikulum|Buka Kurikulum Relawan (+XP)]
[NAV:tugas-posko|Buka Tugas & Checklist Posko]
[NAV:absensi-posko|Buka Absensi Posko (GPS/QR)]
[NAV:kalender-islam|Buka Kalender Sosial & Hijriyah]
[NAV:sdgs-berdaya|Buka Pusat SDGs Cerdas Berdaya]
[NAV:leaderboard|Lihat Leaderboard Top 10]
[NAV:volunteer-profile|Buka Profil & Lencana]
[NAV:analytics|Buka Dasbor Analitik]
[NAV:reports|Lihat Laporan Audit]
[NAV:modal:zakat-calculator|Buka Kalkulator Zakat]
[NAV:modal:quick-donate|Donasi / Zakat Sekarang]
Hanya sertakan tag [NAV:...] yang benar-benar relevan dengan pertanyaan pengguna, dan selalu letakkan di akhir respons.`;
}

function parseApiError(err: unknown): { status: number; code: string; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage.includes('MISSING_GEMINI_API_KEY')) {
    return {
      status: 503,
      code: 'MISSING_API_KEY',
      message:
        'Konfigurasi GEMINI_API_KEY belum tersedia di server. Silakan periksa atau pilih API key di panel Settings > Secrets.',
    };
  }

  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      code: 'API_KEY_ERROR',
      message:
        'API key tidak valid atau tidak memiliki izin akses. Silakan periksa API key Anda di panel Settings > Secrets.',
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'Batas kuota permintaan AI sementara tercapai. Silakan tunggu beberapa saat lalu coba lagi.',
    };
  }

  return {
    status: 500,
    code: 'AI_REQUEST_FAILED',
    message: 'Gagal memproses permintaan asisten virtual. Silakan coba kembali beberapa saat lagi.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'islamicity-relawan-assistant' });
  });

  app.post('/api/assistant/reset', (req, res) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : '';
    if (sessionId) {
      sessionInteractionMap.delete(sessionId);
    }
    res.json({ ok: true });
  });

  app.post('/api/assistant/chat', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    const history: ChatHistoryItem[] = Array.isArray(req.body?.history) ? req.body.history : [];
    const context: PlatformContextPayload | undefined = req.body?.context;

    if (!message) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const parsed = parseApiError(err);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
      return;
    }

    const systemInstruction = buildSystemInstruction(context);
    const verifiedPreviousInteractionId = sessionId ? sessionInteractionMap.get(sessionId) : undefined;

    // Build fallback contextual prompt if server does not have an active interaction chain
    const buildContextualPrompt = () => {
      const trimmedHistory = history.slice(-8);
      if (trimmedHistory.length === 0) return message;
      const transcript = trimmedHistory
        .map((h) => `${h.role === 'user' ? 'Pengguna' : 'Asisten Amanah'}: ${h.text}`)
        .join('\n\n');
      return `Riwayat percakapan sebelumnya:\n${transcript}\n\nPertanyaan terbaru Pengguna:\n${message}`;
    };

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendSseEvent = (eventName: string, payload: unknown) => {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    const runStream = async (usePreviousId: boolean) => {
      const streamParams = usePreviousId && verifiedPreviousInteractionId
        ? {
            model: 'gemini-4-hydrogen',
            input: message,
            previous_interaction_id: verifiedPreviousInteractionId,
            system_instruction: systemInstruction,
            stream: true as const,
            generation_config: {
              thinking_level: 'low' as const,
            },
          }
        : {
            model: 'gemini-4-hydrogen',
            input: buildContextualPrompt(),
            system_instruction: systemInstruction,
            stream: true as const,
            store: Boolean(sessionId),
            generation_config: {
              thinking_level: 'low' as const,
            },
          };

      const stream = await ai.interactions.create(streamParams);
      let nextInteractionId = '';

      for await (const event of stream) {
        if (event.event_type === 'interaction.created' || event.event_type === 'interaction.completed') {
          if (event.interaction?.id) {
            nextInteractionId = event.interaction.id;
          }
        } else if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          sendSseEvent('delta', { text: event.delta.text });
        }
      }

      if (sessionId && nextInteractionId) {
        sessionInteractionMap.set(sessionId, nextInteractionId);
      }
    };

    try {
      try {
        await runStream(Boolean(verifiedPreviousInteractionId));
      } catch (innerErr) {
        // Fallback if stored previous_interaction_id expired or became invalid
        const errMsg = innerErr instanceof Error ? innerErr.message : String(innerErr);
        if (verifiedPreviousInteractionId && (errMsg.includes('400') || errMsg.includes('404') || errMsg.includes('NOT_FOUND'))) {
          if (sessionId) sessionInteractionMap.delete(sessionId);
          await runStream(false);
        } else {
          throw innerErr;
        }
      }

      sendSseEvent('done', { ok: true });
      res.end();
    } catch (err) {
      console.error('Assistant API Error:', err);
      const parsed = parseApiError(err);
      sendSseEvent('error', { error: parsed.message, code: parsed.code });
      res.end();
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Islamicity Relawan server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
