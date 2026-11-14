import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Smile, CalendarCheck, BookOpen, TrendingUp,
  AlertTriangle, Lightbulb, ChevronRight, Sparkles,
  HeartPulse, MessageSquare, Users, Bot, Calendar
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import type { Appointment } from '../types';
import { useAuthReady } from '../hooks/useAuthReady';
import { Skeleton } from '../components/common/SkeletonLoader';

const DAILY_TIPS = [
  'Take a 5-minute pause away from screens. Your mind needs gentle stillness to restore focus.',
  'Practice box breathing: inhale for 4 counts, hold for 4, exhale for 4, hold for 4. Repeat gently.',
  'A short mindful walk outdoors resets your nervous system and softens anxiety.',
  'Hydration and nourishment are foundational forms of self-compassion.',
  'Reflect on one small kindness you experienced or offered today.',
];

const quickLinks = [
  { to: '/mood-journal',      icon: Smile,         label: 'Mood Journal',     desc: 'Check in with yourself' },
  { to: '/appointments/book', icon: CalendarCheck,  label: 'Book Session',     desc: 'Schedule counsellor time' },
  { to: '/resources',         icon: BookOpen,       label: 'Resource Hub',     desc: 'Mindful guides & audio' },
  { to: '/wellness-tracker',  icon: TrendingUp,     label: 'My Progress',      desc: 'Goals and milestones' },
  { to: '/messages',          icon: MessageSquare,  label: 'Messages',         desc: 'Care team connection' },
  { to: '/forum',             icon: Users,          label: 'Community',        desc: 'Peer safe space' },
  { to: '/mindbot',          icon: Bot,            label: 'MindBot AI',       desc: 'Empathetic companion' },
  { to: '/crisis-support',    icon: AlertTriangle,  label: 'Crisis Support',   desc: 'Immediate 24/7 care', isCrisis: true },
];

const DashboardPage = () => {
  const { user } = useAuth();
  const authReady = useAuthReady();
  const navigate = useNavigate();

  const [nextAppt, setNextAppt] = useState<Appointment | null>(null);
  const [moodStreak, setMoodStreak] = useState<number>(0);
  const [completedSessions, setCompletedSessions] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const tip = DAILY_TIPS[new Date().getDay() % DAILY_TIPS.length];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  useEffect(() => {
    if (!authReady) return;

    Promise.allSettled([
      apiClient.get<Appointment[]>('/appointments/upcoming'),
      apiClient.get<Appointment[]>('/appointments?status=COMPLETED'),
      apiClient.get<{ totalEntries?: number }>('/mood/stats?days=7'),
    ]).then(([upcomingRes, completedRes, moodRes]) => {
      if (upcomingRes.status === 'fulfilled') {
        const list = Array.isArray(upcomingRes.value)
          ? upcomingRes.value
          : (upcomingRes.value as { content?: Appointment[] }).content ?? [];
        const upcoming = list
          .filter((a) => a.status !== 'CANCELLED')
          .sort(
            (a, b) =>
              new Date(a.scheduledStartTime).getTime() -
              new Date(b.scheduledStartTime).getTime()
          );
        setNextAppt(upcoming[0] ?? null);
      }

      if (completedRes.status === 'fulfilled') {
        const list = Array.isArray(completedRes.value)
          ? completedRes.value
          : (completedRes.value as { content?: Appointment[] }).content ?? [];
        setCompletedSessions(list.length);
      }

      if (moodRes.status === 'fulfilled') {
        setMoodStreak(moodRes.value?.totalEntries ?? 0);
      }

      setLoading(false);
    });
  }, [authReady]);

  const fmtAppt = (iso: string) =>
    new Date(iso).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* ── Greeting & Daily Reflection ── */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <div className="md:col-span-2 space-y-2">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#8E9E96]">
            {today}
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] leading-tight">
            {getGreeting()}, {user?.firstName ?? 'Friend'}
          </h1>
          <p className="text-sm sm:text-base text-[#586860] dark:text-[#94A39A] max-w-prose leading-relaxed">
            Take a deep breath and settle in. How is your inner landscape feeling today?
          </p>
        </div>

        {/* Daily Mindful Reflection */}
        <div className="mindful-card p-6 flex flex-col justify-between gap-3 bg-[#F4F2EC] dark:bg-[#18201D] border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
          <div className="flex items-center gap-2 text-[#2E5A44] dark:text-[#528D6D]">
            <Lightbulb size={18} />
            <span className="text-xs font-bold uppercase tracking-wider">Mindful Thought</span>
          </div>
          <p className="text-xs sm:text-sm text-[#1C2420] dark:text-[#EDEDE8] italic leading-relaxed">
            "{tip}"
          </p>
        </div>
      </section>

      {/* ── Quick Access (8pt grid, calm stone/sage styling) ── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] flex items-center gap-2">
            <Sparkles size={18} className="text-[#2E5A44] dark:text-[#528D6D]" />
            Sanctuary Tools
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {quickLinks.map(({ to, icon: Icon, label, desc, isCrisis }) => (
            <Link
              key={label}
              to={to}
              className={`group mindful-card p-5 flex flex-col items-center text-center gap-3 transition-all duration-300 hover:-translate-y-0.5 ${
                isCrisis
                  ? 'hover:border-[#B35638]/40 dark:hover:border-[#B35638]/50'
                  : 'hover:border-[#2E5A44]/40 dark:hover:border-[#528D6D]/40'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-300 ${
                  isCrisis
                    ? 'bg-[#FDF2EE] dark:bg-[#B35638]/15 text-[#B35638] dark:text-[#E27D60] group-hover:bg-[#FCE6DF]'
                    : 'bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] group-hover:bg-[#DFEAE2]'
                }`}
              >
                <Icon size={22} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#1C2420] dark:text-[#EDEDE8]">
                  {label}
                </h3>
                <p className="text-xs text-[#8E9E96] dark:text-[#586860] mt-0.5 line-clamp-1">
                  {desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Upcoming Session Banner ── */}
      <section>
        <div className="relative rounded-2xl p-6 sm:p-8 overflow-hidden bg-[#244836] dark:bg-[#18201D] text-white border border-[#2E5A44]/50 dark:border-[rgba(255,255,255,0.08)] shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center flex-shrink-0 text-emerald-200">
                <HeartPulse size={26} />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-emerald-300 uppercase tracking-widest">
                  Upcoming Appointment
                </p>
                {loading ? (
                  <Skeleton width={180} height={24} className="bg-white/20" />
                ) : nextAppt ? (
                  <>
                    <h3 className="text-lg sm:text-xl font-serif font-bold text-white">
                      {nextAppt.appointmentType?.replace('_', ' ')} Counselling Session
                    </h3>
                    <p className="text-xs sm:text-sm text-emerald-100/80">
                      {fmtAppt(nextAppt.scheduledStartTime)}
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg sm:text-xl font-serif font-bold text-white">
                      No active sessions booked
                    </h3>
                    <p className="text-xs sm:text-sm text-emerald-100/70">
                      Connect with a certified counsellor whenever you feel ready.
                    </p>
                  </>
                )}
              </div>
            </div>

            <Link
              to={nextAppt ? '/appointments' : '/appointments/book'}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-all duration-200 self-stretch sm:self-auto justify-center"
            >
              <span>{nextAppt ? 'View Details' : 'Book a Session'}</span>
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Wellness Snapshot Metrics ── */}
      <section className="space-y-4">
        <h2 className="text-lg font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
          Wellness Snapshot
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Mood */}
          <div
            onClick={() => navigate('/mood-journal')}
            className="mindful-card p-6 cursor-pointer hover:border-[#2E5A44]/30 transition-all duration-300 space-y-2"
          >
            <div className="flex items-center justify-between text-[#8E9E96]">
              <span className="text-xs font-semibold uppercase tracking-wider">Mood Streak</span>
              <Smile size={18} className="text-[#2E5A44] dark:text-[#528D6D]" />
            </div>
            {loading ? (
              <Skeleton width={80} height={32} />
            ) : (
              <p className="text-3xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
                {moodStreak > 0 ? `${moodStreak} Days` : '0 Days'}
              </p>
            )}
            <p className="text-xs text-[#586860] dark:text-[#94A39A]">
              {moodStreak > 0 ? 'Consistent check-ins logged' : 'Log your thoughts today'}
            </p>
          </div>

          {/* Card 2: Sessions */}
          <div
            onClick={() => navigate('/appointments')}
            className="mindful-card p-6 cursor-pointer hover:border-[#2E5A44]/30 transition-all duration-300 space-y-2"
          >
            <div className="flex items-center justify-between text-[#8E9E96]">
              <span className="text-xs font-semibold uppercase tracking-wider">Completed Sessions</span>
              <Calendar size={18} className="text-[#2E5A44] dark:text-[#528D6D]" />
            </div>
            {loading ? (
              <Skeleton width={60} height={32} />
            ) : (
              <p className="text-3xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
                {completedSessions}
              </p>
            )}
            <p className="text-xs text-[#586860] dark:text-[#94A39A]">
              {completedSessions > 0 ? 'Clinical sessions attended' : 'Your completed sessions will appear here'}
            </p>
          </div>

          {/* Card 3: Goals */}
          <div
            onClick={() => navigate('/wellness-tracker')}
            className="mindful-card p-6 cursor-pointer hover:border-[#2E5A44]/30 transition-all duration-300 space-y-2"
          >
            <div className="flex items-center justify-between text-[#8E9E96]">
              <span className="text-xs font-semibold uppercase tracking-wider">Self-Care Goals</span>
              <TrendingUp size={18} className="text-[#2E5A44] dark:text-[#528D6D]" />
            </div>
            <p className="text-3xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
              Track →
            </p>
            <p className="text-xs text-[#586860] dark:text-[#94A39A]">
              Review milestones and reflections
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
