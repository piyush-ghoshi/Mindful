import { Download, AlertTriangle, CheckCircle, AlertCircle, Info, Sparkles } from 'lucide-react';
import type { MentalHealthReportDto, SeverityLevel } from '../services/chatService';

interface Props {
  report: MentalHealthReportDto;
  userName?: string;
  onDownload?: () => void;
}

const SEVERITY_CONFIG: Record<SeverityLevel, {
  label: string; bar: string; bg: string; border: string;
  text: string; icon: React.ElementType; score: string;
}> = {
  LOW: {
    label: 'Balanced',
    bar: 'bg-[#528D6D]',
    bg: 'bg-[#528D6D]/10',
    border: 'border-[#528D6D]/25',
    text: 'text-[#2E5A44] dark:text-[#528D6D]',
    icon: CheckCircle,
    score: 'text-[#2E5A44] dark:text-[#528D6D]',
  },
  MODERATE: {
    label: 'Mild Strain',
    bar: 'bg-[#C28E3A]',
    bg: 'bg-[#C28E3A]/10',
    border: 'border-[#C28E3A]/25',
    text: 'text-[#8C6D1F] dark:text-[#D4A347]',
    icon: Info,
    score: 'text-[#8C6D1F] dark:text-[#D4A347]',
  },
  HIGH: {
    label: 'Elevated Stress',
    bar: 'bg-[#B35638]',
    bg: 'bg-[#B35638]/10',
    border: 'border-[#B35638]/25',
    text: 'text-[#B35638]',
    icon: AlertCircle,
    score: 'text-[#B35638]',
  },
  SEVERE: {
    label: 'Urgent Care Suggested',
    bar: 'bg-[#B35638]',
    bg: 'bg-[#B35638]/15',
    border: 'border-[#B35638]/30',
    text: 'text-[#B35638]',
    icon: AlertTriangle,
    score: 'text-[#B35638]',
  },
};

const MindBotReport = ({ report, userName, onDownload }: Props) => {
  const cfg = SEVERITY_CONFIG[report.mentalStateLevel] ?? SEVERITY_CONFIG.LOW;
  const StatusIcon = cfg.icon;
  const date = new Date(report.createdAt).toLocaleDateString('en-US', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const scorePercent = report.wellnessScore;
  const barColor =
    scorePercent >= 70 ? 'bg-[#528D6D]' :
    scorePercent >= 45 ? 'bg-[#C28E3A]' : 'bg-[#B35638]';

  return (
    <div
      id="mindbot-report"
      className="bg-white dark:bg-[#18201D] rounded-3xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] overflow-hidden text-slate-800 dark:text-[#EDEDE8] max-w-2xl mx-auto shadow-sm"
    >
      {/* ── Report header band ── */}
      <div className="relative bg-[#141C19] border-b border-[rgba(255,255,255,0.08)] px-8 py-6 text-[#EDEDE8] overflow-hidden">
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-semibold tracking-wider uppercase text-[#528D6D]">
                Mindful &middot; Assessment Report
              </span>
            </div>
            <h2 className="text-2xl font-serif font-bold leading-tight text-[#EDEDE8]">{report.title}</h2>
            <p className="text-[#94A39A] text-xs mt-1">{userName || 'Student'} &middot; {date}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-3xl font-serif font-bold text-[#EDEDE8]">
              {report.wellnessScore}
              <span className="text-sm font-sans font-normal text-[#94A39A]">/100</span>
            </div>
            <p className="text-[#94A39A] text-[11px] font-medium mt-0.5">Wellness Index</p>
          </div>
        </div>

        {/* Score bar */}
        <div className="mt-5">
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${barColor}`}
              style={{ width: `${scorePercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-[#7A8A82] mt-1.5 font-medium">
            <span>Severe</span>
            <span>Needs Care</span>
            <span>Fair</span>
            <span>Balanced</span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* ── Mental state indicator ── */}
        <div className={`flex items-center gap-3 p-4 rounded-2xl border ${cfg.bg} ${cfg.border}`}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0">
            <StatusIcon size={20} className={cfg.text} />
          </div>
          <div>
            <p className={`font-semibold text-sm ${cfg.text}`}>Mental State: {cfg.label}</p>
            <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-0.5">
              Phase {report.phaseNumber} Assessment &middot; Score: {report.wellnessScore}/100
            </p>
          </div>
          {report.counsellorReferralSuggested && (
            <div className="ml-auto px-3 py-1 bg-[#B35638]/10 text-[#B35638] rounded-full text-xs font-semibold border border-[#B35638]/25">
              Counsellor Recommended
            </div>
          )}
        </div>

        {/* ── Condition points ── */}
        <section>
          <h3 className="text-xs font-semibold text-slate-600 dark:text-[#94A39A] uppercase tracking-wider mb-2.5 flex items-center gap-2">
            <span className="w-1.5 h-3 bg-[#2E5A44] dark:bg-[#528D6D] rounded-full inline-block" />
            Observed Condition
          </h3>
          <ul className="space-y-1.5">
            {report.conditionPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-[#B0BCB6] leading-relaxed">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-[#2E5A44] dark:bg-[#528D6D] flex-shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* ── Recommended exercises ── */}
          <section className="bg-[#F8F7F4] dark:bg-[#141C19] rounded-2xl p-4 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
            <h3 className="text-xs font-semibold text-[#2E5A44] dark:text-[#528D6D] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles size={13} />
              Recommended Exercises
            </h3>
            <ul className="space-y-1.5">
              {report.recommendedExercises.map((ex, i) => (
                <li key={i} className="text-xs text-slate-600 dark:text-[#B0BCB6] flex items-start gap-1.5 leading-relaxed">
                  <span className="mt-1.5 w-1 h-1 rounded-full bg-[#2E5A44] dark:bg-[#528D6D] flex-shrink-0" />
                  <span>{ex}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* ── Meditations ── */}
          <section className="bg-[#F8F7F4] dark:bg-[#141C19] rounded-2xl p-4 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles size={13} className="text-[#B35638]" />
              Mindful Practices
            </h3>
            <ul className="space-y-1.5">
              {report.recommendedMeditations.map((m, i) => (
                <li key={i} className="text-xs text-slate-600 dark:text-[#B0BCB6] flex items-start gap-1.5 leading-relaxed">
                  <span className="mt-1.5 w-1 h-1 rounded-full bg-[#B35638] flex-shrink-0" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ── Conclusion ── */}
        <section className="bg-[#F8F7F4] dark:bg-[#141C19] rounded-2xl p-4 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] uppercase tracking-wider mb-1.5">
            Clinical Summary
          </h3>
          <p className="text-xs text-slate-600 dark:text-[#B0BCB6] leading-relaxed">{report.conclusion}</p>
        </section>

        {/* ── Disclaimer + download ── */}
        <div className="border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-[10px] text-slate-400 dark:text-[#7A8A82] leading-relaxed max-w-sm">
            This assessment provides educational mindfulness insights and is not a clinical diagnosis. If you need crisis assistance, contact a counselor or emergency services.
          </p>
          {onDownload && (
            <button
              onClick={onDownload}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs flex-shrink-0 min-h-[38px]"
            >
              <Download size={13} />
              <span>Download HTML Report</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MindBotReport;
