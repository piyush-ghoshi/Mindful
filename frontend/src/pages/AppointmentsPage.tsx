import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck, Plus, Clock, Video, Phone, MapPin,
  XCircle, CheckCircle2, AlertCircle, RefreshCw, MessageSquare
} from 'lucide-react';
import { apiClient } from '../services/api';
import type { Appointment } from '../types';
import { useAuthReady } from '../hooks/useAuthReady';
import { AppointmentsSkeleton } from '../components/common/SkeletonLoader';
import EmptyState from '../components/common/EmptyState';

const STATUS_CONFIG: Record<string, { label: string; badge: string; icon: React.ElementType }> = {
  SCHEDULED:   { label: 'Scheduled',   badge: 'bg-[#EBF2ED] text-[#2E5A44] dark:bg-[#222B27] dark:text-[#528D6D]',  icon: Clock },
  CONFIRMED:   { label: 'Confirmed',   badge: 'bg-[#EBF2ED] text-[#2E5A44] dark:bg-[#222B27] dark:text-[#528D6D]',  icon: CheckCircle2 },
  IN_PROGRESS: { label: 'In Progress', badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300', icon: AlertCircle },
  COMPLETED:   { label: 'Completed',   badge: 'bg-[#F4F2EC] text-[#586860] dark:bg-[#18201D] dark:text-[#94A39A]',  icon: CheckCircle2 },
  CANCELLED:   { label: 'Cancelled',   badge: 'bg-[#FDF2EE] text-[#B35638] dark:bg-[#B35638]/20 dark:text-[#E27D60]', icon: XCircle },
  NO_SHOW:     { label: 'No Show',     badge: 'bg-[#FDF2EE] text-[#B35638] dark:bg-[#B35638]/20 dark:text-[#E27D60]', icon: XCircle },
  RESCHEDULED: { label: 'Rescheduled', badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300', icon: Clock },
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  VIDEO: Video,
  PHONE: Phone,
  IN_PERSON: MapPin,
};

const AppointmentsPage = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const authReady = useAuthReady();

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<Appointment[] | { content?: Appointment[]; data?: Appointment[] }>('/appointments');
      const list = Array.isArray(res)
        ? res
        : (res as { content?: Appointment[]; data?: Appointment[] }).content ??
          (res as { content?: Appointment[]; data?: Appointment[] }).data ??
          [];
      setAppointments(list);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message;
      setError(msg || 'Could not load your appointments at this time.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authReady) {
      fetchAppointments();
    }
  }, [authReady, fetchAppointments]);

  const now = new Date();
  const upcoming = appointments.filter(
    (a) => new Date(a.scheduledStartTime) >= now && a.status !== 'CANCELLED'
  );
  const past = appointments.filter(
    (a) => new Date(a.scheduledStartTime) < now || a.status === 'CANCELLED' || a.status === 'COMPLETED'
  );
  const displayed = activeTab === 'upcoming' ? upcoming : past;

  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Date(iso).toLocaleString('en-US', opts);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] flex items-center gap-3">
            <CalendarCheck size={28} className="text-[#2E5A44] dark:text-[#528D6D]" />
            Counselling Sessions
          </h1>
          <p className="text-sm text-[#586860] dark:text-[#94A39A] mt-1 max-w-prose">
            Review your upcoming appointments, clinical notes, and session scheduling.
          </p>
        </div>

        <Link
          to="/appointments/book"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2E5A44] hover:bg-[#244836] text-white rounded-xl font-medium text-sm transition-colors shadow-xs"
        >
          <Plus size={16} />
          Book Session
        </Link>
      </div>

      {/* ── Filter Tabs ── */}
      <div className="flex gap-1 bg-[#F4F2EC] dark:bg-[#18201D] p-1 rounded-xl w-fit border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
        {(['upcoming', 'past'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all duration-200 ${
              activeTab === tab
                ? 'bg-white dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] shadow-xs'
                : 'text-[#586860] dark:text-[#94A39A] hover:text-[#1C2420] dark:hover:text-[#EDEDE8]'
            }`}
          >
            {tab} ({tab === 'upcoming' ? upcoming.length : past.length})
          </button>
        ))}
      </div>

      {/* ── Content View States ── */}
      {loading ? (
        <AppointmentsSkeleton />
      ) : error ? (
        <div className="p-8 rounded-2xl bg-[#FDF2EE] dark:bg-[#B35638]/10 border border-[#B35638]/20 text-center space-y-4">
          <AlertCircle size={28} className="text-[#B35638] mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#1C2420] dark:text-[#EDEDE8]">
              Unable to load sessions
            </h3>
            <p className="text-sm text-[#586860] dark:text-[#94A39A]">{error}</p>
          </div>
          <button
            onClick={fetchAppointments}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2E5A44] text-white text-xs font-semibold hover:bg-[#244836] transition-colors"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      ) : displayed.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={activeTab === 'upcoming' ? 'No upcoming sessions' : 'No past sessions'}
          description={
            activeTab === 'upcoming'
              ? 'You have no appointments currently scheduled. Take the time to book a confidential session with one of our licensed counsellors.'
              : 'You have no past appointment history recorded.'
          }
          actionText={activeTab === 'upcoming' ? 'Book a Session' : undefined}
          actionTo={activeTab === 'upcoming' ? '/appointments/book' : undefined}
        />
      ) : (
        <div className="space-y-4">
          {displayed.map((apt) => {
            const statusInfo = STATUS_CONFIG[apt.status] || {
              label: apt.status,
              badge: 'bg-[#F4F2EC] text-[#586860]',
              icon: Clock,
            };
            const StatusIcon = statusInfo.icon;
            const TypeIcon = TYPE_ICONS[apt.appointmentType] || Video;

            return (
              <div
                key={apt.id}
                className="mindful-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <TypeIcon size={22} />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
                        {apt.counsellorName ? `Session with ${apt.counsellorName}` : 'Confidential Counselling Session'}
                      </h3>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusInfo.badge}`}>
                        <StatusIcon size={12} />
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#586860] dark:text-[#94A39A]">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock size={13} className="text-[#8E9E96]" />
                        {fmt(apt.scheduledStartTime, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span>•</span>
                      <span>{apt.appointmentType.replace('_', ' ')} Format</span>
                    </div>

                    {apt.reason && (
                      <p className="text-xs text-[#8E9E96] italic mt-1 line-clamp-1">
                        "{apt.reason}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
                  {apt.counsellorId && (
                    <button
                      onClick={() => navigate('/messages')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[rgba(30,41,35,0.1)] dark:border-[rgba(255,255,255,0.1)] hover:bg-[#F4F2EC] dark:hover:bg-[#222B27] text-xs font-medium text-[#1C2420] dark:text-[#EDEDE8] transition-colors"
                    >
                      <MessageSquare size={14} />
                      Message
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AppointmentsPage;
