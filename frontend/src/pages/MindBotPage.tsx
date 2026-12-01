import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send, Mic, MicOff, Paperclip, FileText, Download,
  ChevronDown, RefreshCw, Brain, AlertTriangle,
  Shield, Sparkles, Loader2, X, ArrowRight, CheckCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  chatService,
  type ChatMessageDto,
  type ChatSessionDto,
  type MentalHealthReportDto,
  type RateLimitInfo,
} from '../services/chatService';
import MindBotReport from '../components/MindBotReport';
import { formatServerTime, parseServerDate } from '../utils/dateUtils';

// ── Markdown-lite renderer (bold + italic + newlines) ────────────────────────
const renderContent = (text: string) => {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-semibold text-inherit">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i} className="italic opacity-90">{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
};

const MessageBubble = ({ msg }: { msg: ChatMessageDto }) => {
  const isBot = msg.role === 'BOT';
  return (
    <div className={`flex gap-3 ${isBot ? 'justify-start' : 'justify-end'} mb-4`}>
      {isBot && (
        <div className="w-8 h-8 rounded-xl bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#2E5A44]/20">
          <Brain size={16} />
        </div>
      )}
      <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isBot
          ? 'bg-white dark:bg-[#18201D] text-slate-800 dark:text-[#EDEDE8] border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] shadow-xs rounded-tl-sm'
          : 'bg-[#2E5A44] dark:bg-[#234534] text-white shadow-xs rounded-tr-sm'
      }`}>
        {msg.content.split('\n').map((line, i) => (
          <p key={i} className={i > 0 ? 'mt-1.5' : ''}>{renderContent(line)}</p>
        ))}
        {msg.severityFlag === 'SEVERE' && (
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#B35638] bg-[#B35638]/10 dark:bg-[#B35638]/20 rounded-lg px-2.5 py-1 font-medium border border-[#B35638]/20">
            <AlertTriangle size={12} className="flex-shrink-0" />
            <span>Crisis indicator detected &mdash; please reach out for immediate support</span>
          </div>
        )}
        {!isBot && msg.moodDetected && msg.moodDetected !== 'NEUTRAL' && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-white/90 bg-white/15 backdrop-blur-xs rounded-md px-2 py-0.5 w-fit">
            <span>Detected mood: <strong>{msg.moodDetected.toLowerCase()}</strong></span>
          </div>
        )}
        {msg.createdAt && (
          <p className={`text-[10px] mt-1.5 ${isBot ? 'text-slate-400 dark:text-[#7A8A82]' : 'text-white/60'}`}>
            {formatServerTime(msg.createdAt)}
          </p>
        )}
      </div>
    </div>
  );
};

// ── Session type picker ───────────────────────────────────────────────────────
const SessionPicker = ({ onStart, rateLimitInfo }: {
  onStart: (type: 'ASSESSMENT' | 'CASUAL') => void;
  rateLimitInfo: RateLimitInfo | null;
}) => (
  <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12 space-y-8">
    {/* Welcome */}
    <div className="space-y-3">
      <div className="w-16 h-16 rounded-2xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mx-auto border border-[#2E5A44]/20">
        <Brain size={32} />
      </div>
      <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">
        Welcome to MindBot
      </h1>
      <p className="text-slate-500 dark:text-[#94A39A] max-w-md text-sm leading-relaxed">
        Your private, compassionate space to reflect, decompress, or take a structured wellness assessment.
      </p>
    </div>

    {/* Privacy badge */}
    <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#2E5A44]/8 dark:bg-[#528D6D]/10 border border-[#2E5A44]/20 text-xs text-[#2E5A44] dark:text-[#528D6D] font-medium max-w-md">
      <Shield size={15} className="flex-shrink-0" />
      <span>Every conversation is strictly private and confidential. You are completely safe here.</span>
    </div>

    {/* Session choice */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
      <button
        onClick={() => onStart('ASSESSMENT')}
        className="group flex flex-col items-start gap-3 p-5 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] hover:border-[#2E5A44] dark:hover:border-[#528D6D] hover:shadow-sm transition-all text-left min-h-[140px]"
      >
        <div className="w-10 h-10 rounded-xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center">
          <FileText size={20} />
        </div>
        <div>
          <p className="font-semibold text-slate-800 dark:text-[#EDEDE8] text-sm">Full Assessment</p>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1 leading-relaxed">
            Guided emotional check-in &rarr; generates a personalized wellness report with actionable exercises.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#2E5A44] dark:text-[#528D6D] font-semibold mt-auto">
          <Sparkles size={12} /> Generates report
        </div>
      </button>

      <button
        onClick={() => onStart('CASUAL')}
        className="group flex flex-col items-start gap-3 p-5 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] hover:border-[#2E5A44] dark:hover:border-[#528D6D] hover:shadow-sm transition-all text-left min-h-[140px]"
      >
        <div className="w-10 h-10 rounded-xl bg-[#B35638]/10 text-[#B35638] flex items-center justify-center">
          <Brain size={20} />
        </div>
        <div>
          <p className="font-semibold text-slate-800 dark:text-[#EDEDE8] text-sm">Casual Reflection</p>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1 leading-relaxed">
            Talk openly about day-to-day stress, feelings, exams, sleep, or whatever is on your mind.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#B35638] font-semibold mt-auto">
          <ArrowRight size={12} /> Open conversation
        </div>
      </button>
    </div>

    {/* Rate limit info */}
    {rateLimitInfo && (
      <div className="flex items-center gap-6 text-xs text-slate-500 dark:text-[#94A39A] bg-[#F4F2EC] dark:bg-[#141C19] rounded-xl px-4 py-2.5 border border-[rgba(0,0,0,0.05)] dark:border-[rgba(255,255,255,0.05)]">
        <span>Unlimited chats</span>
        <span>&middot;</span>
        <span>Unlimited reports</span>
        <span>&middot;</span>
        <span className="text-[#2E5A44] dark:text-[#528D6D] font-medium">Session Active</span>
      </div>
    )}
  </div>
);

// ── Main MindBot Page ─────────────────────────────────────────────────────────
const MindBotPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const isReady = !!user;

  const [session,  setSession]  = useState<ChatSessionDto | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [input,    setInput]    = useState('');
  const [sending,  setSending]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [rateLimitInfo, setRateLimitInfo] = useState<RateLimitInfo | null>(null);

  // Report state
  const [report,        setReport]        = useState<MentalHealthReportDto | null>(null);
  const [reports,       setReports]       = useState<MentalHealthReportDto[]>([]);
  const [showReport,    setShowReport]    = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [selectedReport,   setSelectedReport]   = useState<string>('');

  // Upload state
  const [uploadedText, setUploadedText] = useState('');
  const [showUpload,   setShowUpload]   = useState(false);

  // Voice
  const [recording, setRecording] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Load rate limit + past reports + active session
  useEffect(() => {
    if (!isReady) return;
    chatService.getRateLimitInfo().then(setRateLimitInfo).catch(() => {});
    chatService.getReports().then(setReports).catch(() => {});

    setLoading(true);
    chatService.getActiveSession()
      .then(sess => {
        if (sess && sess.messages) {
          setSession(sess);
          setMessages(sess.messages);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isReady]);

  const startSession = useCallback(async (type: 'ASSESSMENT' | 'CASUAL') => {
    setLoading(true); setError('');
    try {
      const sess = await chatService.startSession(type);
      setSession(sess);
      setMessages(sess.messages);
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Failed to start mindfulness session.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const sendMessage = async () => {
    if (!input.trim() || !session || sending) return;
    const content = input.trim();
    setInput('');

    // Optimistic UI
    const userMsg: ChatMessageDto = { role: 'USER', content, createdAt: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setSending(true);

    try {
      const botMsg = await chatService.sendMessage(session.id, content, uploadedText || undefined);
      setMessages(prev => [...prev, botMsg]);
      setUploadedText('');
      setShowUpload(false);

      setSession(prev => prev ? { ...prev, messageCount: prev.messageCount + 1 } : prev);

      if (botMsg.severityFlag === 'SEVERE' || botMsg.content.includes('generating your personalised report') || botMsg.content.includes('Generate Report')) {
        setSession(prev => prev ? { ...prev, isActive: false } : prev);
      }
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Failed to send message.';
      if (msg.includes('limit')) {
        setMessages(prev => [...prev, {
          role: 'BOT',
          content: `⏳ ${msg}\n\nPlease take a brief rest or return in a few moments.`,
          createdAt: new Date().toISOString(),
        }]);
      } else {
        setError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleGenerateReport = async () => {
    if (!session || generatingReport) return;
    setGeneratingReport(true);
    try {
      const r = await chatService.generateReport(session.id);
      setReport(r);
      setReports(prev => [r, ...prev.filter(x => x.id !== r.id)]);
      setSession(prev => prev ? { ...prev, reportGenerated: true, isActive: false } : null);
      setShowReport(true);
      showToast('Wellness report generated successfully.', 'success');
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Failed to generate report.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleLoadReport = async (id: string) => {
    if (!id) return;
    try {
      const r = await chatService.getReport(id);
      setReport(r);
      setShowReport(true);
    } catch {
      setError('Failed to load report');
      showToast('Could not load the requested report.', 'error');
    }
  };

  const handleDownloadReport = () => {
    if (!report) return;

    // Direct file download of a bespoke, editorial styled HTML report
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <title>${report.title} — Mindful</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap');
          body { 
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
            color: #18201D; 
            padding: 48px 24px; 
            max-width: 780px; 
            margin: 0 auto; 
            line-height: 1.6;
            background-color: #FBFBF9;
          }
          .card {
            background: #ffffff;
            padding: 44px;
            border-radius: 20px;
            box-shadow: 0 4px 12px -2px rgba(0, 0, 0, 0.04);
            border: 1px solid rgba(0, 0, 0, 0.08);
            position: relative;
            overflow: hidden;
          }
          h1 { 
            font-family: 'Playfair Display', Georgia, serif;
            color: #111614; 
            font-size: 30px;
            margin-top: 0;
            margin-bottom: 8px;
            font-weight: 700;
          } 
          p.meta {
            color: #586860;
            font-size: 13px;
            margin-bottom: 24px;
          }
          h2 { 
            color: #2E5A44; 
            font-size: 14px; 
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            margin-top: 32px;
            margin-bottom: 14px;
            border-bottom: 1px solid rgba(0, 0, 0, 0.08);
            padding-bottom: 8px;
          }
          .badge { 
            background: #EBF4F0; 
            border: 1px solid #528D6D; 
            color: #2E5A44; 
            padding: 6px 14px; 
            border-radius: 99px; 
            font-size: 12px; 
            font-weight: 600; 
            display: inline-block;
            margin-bottom: 20px;
          }
          .badge.moderate {
            background: #FDF6E2;
            border-color: #E2B84D;
            color: #8C6D1F;
          }
          .badge.high, .badge.severe {
            background: #FDF0EC;
            border-color: #E6A290;
            color: #B35638;
          }
          ul { 
            padding-left: 20px; 
            margin: 0;
          } 
          li { 
            margin: 8px 0; 
            font-size: 14px; 
            color: #2D3934;
          }
          .conclusion-text {
            font-size: 14px;
            color: #2D3934;
            background: #F8F7F4;
            padding: 20px;
            border-radius: 14px;
            border-left: 4px solid #2E5A44;
            margin-top: 14px;
            line-height: 1.65;
          }
          .disclaimer { 
            font-size: 11px; 
            color: #7A8A82; 
            margin-top: 36px; 
            border-top: 1px solid rgba(0, 0, 0, 0.08); 
            padding-top: 20px; 
            line-height: 1.6;
          }
          .watermark { 
            position: absolute; 
            opacity: 0.025; 
            font-size: 110px; 
            font-weight: 900; 
            color: #2E5A44; 
            transform: rotate(-30deg); 
            top: 40%; 
            left: 20%; 
            pointer-events: none; 
            user-select: none;
          }
          .alert-suggested {
            background: #FDF0EC;
            border: 1px solid #E6A290;
            color: #B35638;
            padding: 16px;
            border-radius: 14px;
            font-weight: 500;
            margin-top: 24px;
            font-size: 13px;
          }
          @media print {
            body { background-color: #ffffff; padding: 0; }
            .card { border: none; box-shadow: none; padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="watermark">MINDFUL</div>
          <h1>${report.title}</h1>
          <p class="meta">Patient: ${user?.firstName ?? 'Student'} ${user?.lastName ?? ''} &middot; Date: ${parseServerDate(report.createdAt).toLocaleString()}</p>
          
          <div class="badge ${report.mentalStateLevel.toLowerCase()}">
            Mental State Level: ${report.mentalStateLevel} &middot; Wellness Score: ${report.wellnessScore}/100
          </div>
          
          <h2>Observed Condition Points</h2>
          <ul>
            ${report.conditionPoints.map(p => `<li>${p}</li>`).join('')}
          </ul>
          
          <h2>Recommended Exercises</h2>
          <ul>
            ${report.recommendedExercises.map(e => `<li>${e}</li>`).join('')}
          </ul>
          
          <h2>Recommended Meditations</h2>
          <ul>
            ${report.recommendedMeditations.map(m => `<li>${m}</li>`).join('')}
          </ul>
          
          <h2>Final Assessment Conclusion</h2>
          <div class="conclusion-text">
            ${report.conclusion}
          </div>
          
          ${report.counsellorReferralSuggested ? `
            <div class="alert-suggested">
              <strong>Notice:</strong> Counsellor consultation recommended. Please visit the student dashboard to schedule an appointment.
            </div>
          ` : ''}
          
          <div class="disclaimer">
            <strong>Disclaimer:</strong> This is an AI-generated wellness assessment report for personal educational and guidance reference only. It does not constitute a clinical medical diagnosis or psychiatric prescription. If you are experiencing distress, please consult a licensed mental health professional or counselor.
          </div>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Mindful_Report_Phase_${report.phaseNumber}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Report downloaded.', 'info');
  };

  // Voice input
  const toggleRecording = () => {
    const SR = (window as typeof window & { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition
      || (window as typeof window & { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!SR) {
      showToast('Voice input is not supported in this browser.', 'warning');
      return;
    }

    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const rec = new SR();
    rec.continuous = false; rec.interimResults = false; rec.lang = 'en-IN';
    rec.onresult = (e: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => {
      const transcript = e.results[0][0].transcript;
      setInput(prev => prev + (prev ? ' ' : '') + transcript);
    };
    rec.onerror = () => setRecording(false);
    rec.onend   = () => setRecording(false);
    rec.start();
    recognitionRef.current = rec;
    setRecording(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setUploadedText(ev.target?.result as string ?? '');
      setShowUpload(false);
      showToast('Document attached to session.', 'info');
    };
    reader.readAsText(file);
  };

  const endAndNew = async () => {
    setSession(null);
    setMessages([]);
    setReport(null);
    setShowReport(false);
    setError('');
    setInput('');
    try {
      await chatService.endActiveSession();
    } catch {}
    chatService.getRateLimitInfo().then(setRateLimitInfo).catch(() => {});
    chatService.getReports().then(setReports).catch(() => {});
  };

  const sessionEnded = session && !session.isActive;

  return (
    <div className="flex flex-col h-[calc(100vh-85px)] max-w-4xl mx-auto">

      {/* ── Page header ── */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center border border-[#2E5A44]/20">
            <Brain size={20} />
          </div>
          <div>
            <h1 className="text-xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">MindBot</h1>
            <p className="text-xs text-slate-500 dark:text-[#94A39A]">AI Wellness Companion &middot; Private & Confidential</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Past reports dropdown */}
          {reports.length > 0 && (
            <div className="relative">
              <select
                value={selectedReport}
                onChange={e => { setSelectedReport(e.target.value); handleLoadReport(e.target.value); }}
                className="appearance-none pl-3 pr-8 py-2 text-xs font-medium bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl text-slate-700 dark:text-[#EDEDE8] focus:outline-none focus:border-[#2E5A44] cursor-pointer min-h-[36px]"
              >
                <option value="">Past Reports ({reports.length})</option>
                {reports.map(r => (
                  <option key={r.id} value={r.id}>{r.title} — {new Date(r.createdAt).toLocaleDateString()}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          )}

          {session && session.isActive && messages.length >= 3 && (
            <button
              onClick={handleGenerateReport}
              disabled={generatingReport}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] dark:hover:bg-[#43755A] transition-colors shadow-xs disabled:opacity-60 min-h-[36px]"
            >
              {generatingReport ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              <span>{generatingReport ? 'Generating…' : 'Generate Report'}</span>
            </button>
          )}

          {session && (
            <button
              onClick={endAndNew}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-[#94A39A] hover:bg-black/5 dark:hover:bg-white/5 transition-colors border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] min-h-[36px]"
            >
              <RefreshCw size={13} />
              <span>New Chat</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-3 flex items-center gap-2 p-3 rounded-xl bg-[#B35638]/10 border border-[#B35638]/20 text-[#B35638] text-xs flex-shrink-0">
          <AlertTriangle size={14} />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="p-1 hover:opacity-80"><X size={13} /></button>
        </div>
      )}

      {/* ── Report view overlay ── */}
      {showReport && report && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl">
            <div className="flex items-center justify-between mb-2 px-1">
              <p className="text-xs text-white/80 font-medium">Mental Health Report Preview</p>
              <button
                onClick={() => setShowReport(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close report"
              >
                <X size={16} />
              </button>
            </div>
            <MindBotReport
              report={report}
              userName={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()}
              onDownload={handleDownloadReport}
            />
          </div>
        </div>
      )}

      {/* ── Chat area ── */}
      <div className="flex-1 bg-white/70 dark:bg-[#18201D]/70 backdrop-blur-sm rounded-3xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs overflow-hidden flex flex-col">

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <Loader2 size={24} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
            <p className="text-xs text-slate-400 dark:text-[#7A8A82]">Preparing your safe space…</p>
          </div>
        ) : !session ? (
          <div className="flex-1 overflow-y-auto">
            <SessionPicker onStart={startSession} rateLimitInfo={rateLimitInfo} />
          </div>
        ) : (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2">
              {messages.map((msg, i) => <MessageBubble key={i} msg={msg} />)}

              {sending && (
                <div className="flex gap-3 mb-4">
                  <div className="w-8 h-8 rounded-xl bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center flex-shrink-0">
                    <Brain size={16} />
                  </div>
                  <div className="bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1.5 items-center shadow-xs">
                    {[0, 1, 2].map(i => (
                      <span
                        key={i}
                        className="w-2 h-2 rounded-full bg-[#2E5A44] dark:bg-[#528D6D] animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Session ended banners */}
              {sessionEnded && !session.reportGenerated && session.sessionType === 'ASSESSMENT' && (
                <div className="flex flex-col items-center gap-3 py-6">
                  <div className="text-center">
                    <p className="text-sm font-semibold text-slate-700 dark:text-[#EDEDE8]">Assessment check-in complete</p>
                    <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">Your personalized report is ready to generate.</p>
                  </div>
                  <button
                    onClick={handleGenerateReport}
                    disabled={generatingReport}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] dark:hover:bg-[#43755A] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors disabled:opacity-60 min-h-[44px]"
                  >
                    {generatingReport ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                    <span>{generatingReport ? 'Generating report…' : 'Generate My Wellness Report'}</span>
                  </button>
                </div>
              )}

              {sessionEnded && session.reportGenerated && (
                <div className="flex flex-col items-center gap-3 py-4">
                  <div className="flex items-center gap-2 text-xs text-[#2E5A44] dark:text-[#528D6D] font-medium">
                    <CheckCircle size={15} /> Report generated and securely stored
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowReport(true)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-[#2E5A44] hover:bg-[#234534] text-white rounded-xl text-xs font-semibold transition-colors min-h-[40px]"
                    >
                      <FileText size={14} /> View Report
                    </button>
                    <button
                      onClick={handleDownloadReport}
                      className="flex items-center gap-1.5 px-4 py-2 border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] text-slate-700 dark:text-[#EDEDE8] rounded-xl text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[40px]"
                    >
                      <Download size={14} /> Download HTML
                    </button>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* ── Input area ── */}
            {session.isActive && (
              <div className="flex-shrink-0 p-3 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] space-y-2">
                {/* Upload panel */}
                {showUpload && (
                  <div className="bg-[#F8F7F4] dark:bg-[#141C19] rounded-xl p-3 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] text-xs">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold text-slate-700 dark:text-[#EDEDE8]">Attach reference or past report</p>
                      <button onClick={() => setShowUpload(false)} aria-label="Close attachment"><X size={14} className="text-slate-400" /></button>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-lg text-xs font-medium text-slate-700 dark:text-[#EDEDE8] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[36px]"
                      >
                        <Paperclip size={12} /> Upload File
                      </button>
                      <input ref={fileInputRef} type="file" accept=".txt,.pdf,.docx" className="hidden" onChange={handleFileUpload} />

                      {reports.length > 0 && (
                        <select
                          onChange={e => {
                            const rId = e.target.value;
                            if (!rId) return;
                            const r = reports.find(x => x.id === rId);
                            if (r) {
                              const formatted = `[PAST REPORT REFERENCE]\n` +
                                `Title: ${r.title}\n` +
                                `Date: ${new Date(r.createdAt).toLocaleDateString()}\n` +
                                `Mental State Level: ${r.mentalStateLevel}\n` +
                                `Wellness Score: ${r.wellnessScore}/100\n` +
                                `Observations:\n${r.conditionPoints.map(p => ` - ${p}`).join('\n')}\n` +
                                `Recommendations:\n${r.recommendedExercises.map(ex => ` - ${ex}`).join('\n')}\n` +
                                `Meditations:\n${r.recommendedMeditations.map(m => ` - ${m}`).join('\n')}\n` +
                                `Conclusion: ${r.conclusion}`;
                              setUploadedText(formatted);
                              e.target.value = '';
                            }
                          }}
                          className="px-3 py-1.5 bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-lg text-xs text-slate-700 dark:text-[#EDEDE8] focus:outline-none focus:border-[#2E5A44] cursor-pointer max-w-[200px] min-h-[36px]"
                        >
                          <option value="">Select Past Report</option>
                          {reports.map(r => (
                            <option key={r.id} value={r.id}>{r.title} ({new Date(r.createdAt).toLocaleDateString()})</option>
                          ))}
                        </select>
                      )}
                    </div>
                    {uploadedText && (
                      <p className="text-xs text-[#2E5A44] dark:text-[#528D6D] mt-2 font-medium flex items-center gap-1">
                        <CheckCircle size={11} /> Text loaded ({uploadedText.length} characters)
                      </p>
                    )}
                    <textarea
                      value={uploadedText}
                      onChange={e => setUploadedText(e.target.value)}
                      placeholder="Or paste context/notes here…"
                      rows={3}
                      className="w-full mt-2 bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] resize-none"
                    />
                  </div>
                )}

                {/* Text input row */}
                <div className="flex items-end gap-2">
                  <button
                    onClick={() => setShowUpload(!showUpload)}
                    className={`p-2.5 rounded-xl transition-colors flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center ${
                      uploadedText
                        ? 'bg-[#2E5A44]/15 text-[#2E5A44] dark:text-[#528D6D]'
                        : 'hover:bg-black/5 dark:hover:bg-white/5 text-slate-400'
                    }`}
                    title="Attach reference"
                    aria-label="Attach reference"
                  >
                    <Paperclip size={18} />
                  </button>

                  <textarea
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Reflect here… (Press Enter to send)"
                    rows={1}
                    className="flex-1 bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-2xl px-4 py-2.5 text-sm text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] resize-none transition-all"
                    style={{ maxHeight: '120px' }}
                  />

                  <button
                    onClick={toggleRecording}
                    className={`p-2.5 rounded-xl transition-colors flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center ${
                      recording
                        ? 'bg-[#B35638]/20 text-[#B35638] animate-pulse'
                        : 'hover:bg-black/5 dark:hover:bg-white/5 text-slate-400'
                    }`}
                    title={recording ? 'Stop recording' : 'Voice input'}
                    aria-label={recording ? 'Stop recording' : 'Voice input'}
                  >
                    {recording ? <MicOff size={18} /> : <Mic size={18} />}
                  </button>

                  <button
                    onClick={sendMessage}
                    disabled={!input.trim() || sending}
                    className="p-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] dark:hover:bg-[#43755A] text-white shadow-xs transition-colors disabled:opacity-40 flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    aria-label="Send message"
                  >
                    {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MindBotPage;
