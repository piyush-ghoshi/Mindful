import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck, MessageSquare, TrendingUp,
  Video, Phone, MapPin, AlertCircle, ChevronRight,
  Users, FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { appointmentService } from '../../services/appointmentService';
import type { Appointment } from '../../types';
import EmptyState from '../../components/common/EmptyState';
import SkeletonLoader from '../../components/common/SkeletonLoader';

const StatCard = ({ label, value, sub, icon: Icon }: {
  label: string; value: string | number; sub: string;
  icon: React.ElementType;
}) => (
  <div className="bg-white dark:bg-[#18201D] rounded-2xl p-5 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs relative overflow-hidden">
    <div className="w-8 h-8 rounded-xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mb-3">
      <Icon size={16} />
    </div>
    <p className="text-2xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">{value}</p>
    <p className="text-xs font-medium text-slate-600 dark:text-[#94A39A] mt-0.5">{label}</p>
    <p className="text-[10px] text-slate-400 dark:text-[#7A8A82] mt-0.5">{sub}</p>
  </div>
);

const TYPE_ICONS: Record<string, React.ElementType> = { VIDEO: Video, PHONE: Phone, IN_PERSON: MapPin };

const CounsellorDashboardPage = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = () => {
    setLoading(true);
    appointmentService.getAppointments()
      .then(setAppointments)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleConfirm = async (id: string) => {
    try {
      setLoading(true);
      await appointmentService.confirm(id);
      fetchAppointments();
    } catch {
      setLoading(false);
    }
  };

  const handleDecline = async (id: string) => {
    try {
      setLoading(true);
      await appointmentService.cancel(id, 'Declined by counsellor');
      fetchAppointments();
    } catch {
      setLoading(false);
    }
  };

  const now = new Date();
  const today = appointments.filter(a => {
    const d = new Date(a.scheduledStartTime);
    return d.toDateString() === now.toDateString() && a.status !== 'CANCELLED';
  });
  const pending = appointments.filter(a => a.status === 'SCHEDULED');
  const upcoming = appointments.filter(a => new Date(a.scheduledStartTime) > now && a.status !== 'CANCELLED').slice(0, 5);

  const uniqueStudentsCount = new Set(appointments.map(a => a.studentId).filter(Boolean)).size;

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);
  const weekSessions = appointments.filter(a => {
    const d = new Date(a.scheduledStartTime);
    return d >= startOfWeek && d < endOfWeek && a.status !== 'CANCELLED';
  });

  const greeting = () => {
    const h = now.getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const fmt = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const fmtDate = (iso: string) => {
    const d = new Date(iso);
    if (d.toDateString() === now.toDateString()) return 'Today';
    const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 dark:text-[#7A8A82]">
            {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mt-1">
            {greeting()}, Dr. {user?.lastName ?? user?.firstName}
          </h1>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          <Link
            to="/counsellor/availability"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] hover:border-[#2E5A44] transition-colors min-h-[38px]"
          >
            <CalendarCheck size={14} /> Availability
          </Link>
          <Link
            to="/counsellor/notes"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] hover:border-[#2E5A44] transition-colors min-h-[38px]"
          >
            <FileText size={14} /> Clinical Notes
          </Link>
          <Link
            to="/counsellor/appointments"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs min-h-[38px]"
          >
            <CalendarCheck size={14} /> Schedule View
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Sessions" value={today.length} sub="Scheduled today" icon={CalendarCheck} />
        <StatCard label="Pending Requests" value={pending.length} sub="Action required" icon={AlertCircle} />
        <StatCard label="Total Students" value={uniqueStudentsCount} sub="Under active care" icon={Users} />
        <StatCard label="This Week" value={weekSessions.length} sub="Total consultations" icon={TrendingUp} />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming appointments table */}
        <div className="lg:col-span-2 bg-white dark:bg-[#18201D] rounded-2xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] flex items-center justify-between">
            <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-2">
              <CalendarCheck size={16} className="text-[#2E5A44] dark:text-[#528D6D]" /> Upcoming Consultations
            </h2>
            <Link
              to="/counsellor/appointments"
              className="text-xs font-semibold text-[#2E5A44] dark:text-[#528D6D] hover:underline flex items-center gap-1"
            >
              All Sessions <ChevronRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center justify-between py-2">
                  <SkeletonLoader width="120px" height="16px" rounded="rounded-md" />
                  <SkeletonLoader width="100px" height="16px" rounded="rounded-md" />
                  <SkeletonLoader width="80px" height="24px" rounded="rounded-full" />
                </div>
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={CalendarCheck}
                title="No upcoming sessions"
                description="Student appointments will appear here once bookings are confirmed."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-[#F8F7F4] dark:bg-[#141C19] border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
                    {['Time', 'Student', 'Format', 'Status', ''].map(h => (
                      <th key={h} className="py-2.5 px-5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#7A8A82]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(0,0,0,0.04)] dark:divide-[rgba(255,255,255,0.04)]">
                  {upcoming.map(appt => {
                    const TypeIcon = TYPE_ICONS[appt.appointmentType] ?? Video;
                    const isPending = appt.status === 'SCHEDULED';
                    const isConfirmed = appt.status === 'CONFIRMED';
                    return (
                      <tr key={appt.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                        <td className="py-3 px-5 text-xs text-slate-700 dark:text-[#EDEDE8] whitespace-nowrap">
                          <p className="font-semibold">{fmtDate(appt.scheduledStartTime)}</p>
                          <p className="text-[10px] text-slate-400 dark:text-[#7A8A82]">{fmt(appt.scheduledStartTime)}</p>
                        </td>
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center text-[10px] font-bold">
                              {appt.studentId?.slice(0, 2).toUpperCase() ?? 'ST'}
                            </div>
                            <span className="text-xs text-slate-700 dark:text-[#EDEDE8]">
                              {appt.studentId ? `Student #${appt.studentId.slice(-4)}` : 'Student'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-5">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F8F7F4] dark:bg-[#141C19] text-slate-600 dark:text-[#94A39A]">
                            <TypeIcon size={11} />
                            {appt.appointmentType.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-5">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            isConfirmed ? 'bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D]'
                            : isPending ? 'bg-[#C28E3A]/15 text-[#8C6D1F] dark:text-[#D4A347]'
                            : 'bg-black/5 text-slate-500'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isConfirmed ? 'bg-[#528D6D]' : isPending ? 'bg-[#C28E3A]' : 'bg-slate-400'}`} />
                            {appt.status}
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right">
                          {isPending ? (
                            <div className="flex justify-end gap-1.5">
                              <button
                                onClick={() => handleDecline(appt.id)}
                                className="px-2.5 py-1 border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] text-slate-600 dark:text-[#94A39A] rounded-lg text-xs font-medium hover:bg-black/5 transition-colors"
                              >
                                Decline
                              </button>
                              <button
                                onClick={() => handleConfirm(appt.id)}
                                className="px-2.5 py-1 bg-[#2E5A44] hover:bg-[#234534] text-white rounded-lg text-xs font-semibold transition-colors"
                              >
                                Accept
                              </button>
                            </div>
                          ) : isConfirmed && appt.appointmentType === 'VIDEO' ? (
                            <button className="px-3 py-1 bg-[#2E5A44] hover:bg-[#234534] text-white rounded-lg text-xs font-semibold transition-colors">
                              Enter Room
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Secure messages preview */}
        <div className="bg-white dark:bg-[#18201D] rounded-2xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs flex flex-col">
          <div className="px-6 py-4 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] flex items-center justify-between">
            <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-2">
              <MessageSquare size={16} className="text-[#2E5A44] dark:text-[#528D6D]" /> Student Inbox
            </h2>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare size={36} className="text-slate-300 dark:text-[#586860] mb-2" />
            <p className="text-xs font-semibold text-slate-600 dark:text-[#EDEDE8]">No pending messages</p>
            <p className="text-[11px] text-slate-400 dark:text-[#7A8A82] mt-0.5">Direct inquiries from students will appear here.</p>
          </div>
          <div className="px-4 py-3 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
            <Link
              to="/counsellor/messages"
              className="flex items-center justify-center gap-1 text-xs font-semibold text-[#2E5A44] dark:text-[#528D6D] hover:underline w-full"
            >
              Open Messaging Hub <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CounsellorDashboardPage;
