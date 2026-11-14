import { useState, useEffect, useCallback } from 'react';
import { CalendarCheck, Video, Phone, MapPin, ChevronLeft, ChevronRight, FileText, Loader2 } from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import { useToast } from '../../context/ToastContext';
import type { Appointment } from '../../types';
import EmptyState from '../../components/common/EmptyState';
import SkeletonLoader from '../../components/common/SkeletonLoader';

const TYPE_ICONS: Record<string, React.ElementType> = { VIDEO: Video, PHONE: Phone, IN_PERSON: MapPin };

const STATUS_CFG: Record<string, { label: string; cls: string }> = {
  SCHEDULED:   { label: 'Pending',     cls: 'bg-[#C28E3A]/15 text-[#8C6D1F] dark:text-[#D4A347]' },
  CONFIRMED:   { label: 'Confirmed',   cls: 'bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D]' },
  IN_PROGRESS: { label: 'In Session',   cls: 'bg-[#2E5A44]/15 text-[#2E5A44] dark:text-[#528D6D]' },
  COMPLETED:   { label: 'Completed',   cls: 'bg-black/5 dark:bg-white/5 text-slate-600 dark:text-[#94A39A]' },
  CANCELLED:   { label: 'Cancelled',   cls: 'bg-[#B35638]/15 text-[#B35638]' },
  RESCHEDULED: { label: 'Rescheduled', cls: 'bg-[#C28E3A]/15 text-[#8C6D1F]' },
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
type TabId = 'upcoming' | 'pending' | 'past';

const CounsellorAppointmentsPage = () => {
  const { showToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('pending');
  const [weekOffset, setWeekOffset] = useState(0);
  const [notesModal, setNotesModal] = useState<{ id: string; notes: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    appointmentService.getAppointments()
      .then(setAppointments)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const now = new Date();
  const upcoming = appointments.filter(a => new Date(a.scheduledStartTime) >= now && a.status === 'CONFIRMED');
  const pending  = appointments.filter(a => a.status === 'SCHEDULED');
  const past     = appointments.filter(a => new Date(a.scheduledStartTime) < now || a.status === 'COMPLETED' || a.status === 'CANCELLED');
  const displayed = activeTab === 'upcoming' ? upcoming : activeTab === 'pending' ? pending : past;
  const countFor  = (id: TabId) => id === 'upcoming' ? upcoming.length : id === 'pending' ? pending.length : past.length;

  const fmt     = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const handleAccept = async (id: string) => {
    setActionLoading(id + '-accept');
    try {
      await appointmentService.confirm(id);
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'CONFIRMED' as Appointment['status'] } : a));
      showToast('Session confirmed successfully.', 'success');
    } catch {
      showToast('Could not confirm appointment. Please retry.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDecline = async (id: string) => {
    setActionLoading(id + '-decline');
    try {
      await appointmentService.cancel(id, 'Declined by counsellor');
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'CANCELLED' as Appointment['status'] } : a));
      showToast('Session request declined.', 'info');
    } catch {
      showToast('Could not decline appointment. Please retry.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleComplete = async (id: string, notes: string) => {
    try {
      await appointmentService.markComplete(id, notes);
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'COMPLETED' as Appointment['status'] } : a));
      setNotesModal(null);
      showToast('Session marked as completed.', 'success');
    } catch {
      showToast('Failed to record completion.', 'error');
    }
  };

  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay() + weekOffset * 7);
  const weekDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(weekStart); d.setDate(weekStart.getDate() + i); return d; });
  const apptsByDay = (day: Date) => appointments.filter(a => new Date(a.scheduledStartTime).toDateString() === day.toDateString());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-3">
          <CalendarCheck size={26} className="text-[#2E5A44] dark:text-[#528D6D]" /> Consultations Schedule
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">Review student requests and manage appointment flow.</p>
      </div>

      {/* Weekly calendar */}
      <div className="bg-white dark:bg-[#18201D] rounded-2xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">Week at a Glance</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setWeekOffset(w => w - 1)}
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-slate-500 transition-colors"
              aria-label="Previous week"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8]">
              {weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {weekDays[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            <button
              onClick={() => setWeekOffset(w => w + 1)}
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-slate-500 transition-colors"
              aria-label="Next week"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 min-h-[140px]">
          {weekDays.map((day, i) => {
            const isToday = day.toDateString() === now.toDateString();
            const dayAppts = apptsByDay(day);
            return (
              <div key={i} className={`flex flex-col gap-1 ${(i === 0 || i === 6) ? 'opacity-40' : ''}`}>
                <div className="text-center pb-2 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#7A8A82]">{DAYS[i]}</p>
                  <div className={`text-xs font-bold mt-1 w-7 h-7 mx-auto flex items-center justify-center rounded-full ${isToday ? 'bg-[#2E5A44] text-white' : 'text-slate-700 dark:text-[#EDEDE8]'}`}>
                    {day.getDate()}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  {dayAppts.slice(0, 3).map(a => (
                    <div key={a.id} className="p-1 rounded text-[10px] font-semibold bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] truncate">
                      {fmt(a.scheduledStartTime)}
                    </div>
                  ))}
                  {dayAppts.length > 3 && (
                    <p className="text-[10px] text-slate-400 text-center">+{dayAppts.length - 3}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)]">
        {(['upcoming', 'pending', 'past'] as TabId[]).map(id => {
          const labels: Record<TabId, string> = { upcoming: 'Confirmed', pending: 'Pending Requests', past: 'Past Sessions' };
          const count = countFor(id);
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                active
                  ? 'border-[#2E5A44] dark:border-[#528D6D] text-[#2E5A44] dark:text-[#528D6D]'
                  : 'border-transparent text-slate-500 dark:text-[#94A39A] hover:text-slate-800'
              }`}
            >
              <span>{labels[id]}</span>
              {id === 'pending' && count > 0 ? (
                <span className="bg-[#B35638] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {count}
                </span>
              ) : (
                <span className="text-[10px] text-slate-400">({count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white dark:bg-[#18201D] rounded-2xl p-4 border border-[rgba(0,0,0,0.06)] flex items-center justify-between">
              <SkeletonLoader width="140px" height="16px" rounded="rounded-md" />
              <SkeletonLoader width="120px" height="16px" rounded="rounded-md" />
              <SkeletonLoader width="80px" height="28px" rounded="rounded-xl" />
            </div>
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={`No ${activeTab} sessions`}
          description="Your consultation calendar is calm and up-to-date."
        />
      ) : (
        <div className="bg-white dark:bg-[#18201D] rounded-2xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#F8F7F4] dark:bg-[#141C19] border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
                {['Student', 'Date & Time', 'Format', 'Focus Area', 'Status', 'Actions'].map(h => (
                  <th key={h} className="py-2.5 px-4 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#7A8A82]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(0,0,0,0.04)] dark:divide-[rgba(255,255,255,0.04)]">
              {displayed.map(appt => {
                const TypeIcon = TYPE_ICONS[appt.appointmentType] ?? Video;
                const cfg = STATUS_CFG[appt.status] ?? STATUS_CFG.SCHEDULED;
                const isPending = appt.status === 'SCHEDULED';
                const isConfirmedVideo = appt.status === 'CONFIRMED' && appt.appointmentType === 'VIDEO';
                const isCompleted = appt.status === 'COMPLETED';
                return (
                  <tr key={appt.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center text-[10px] font-bold">
                          {(appt as { studentName?: string }).studentName?.[0] ?? appt.studentId?.slice(-2).toUpperCase() ?? 'ST'}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8]">{(appt as { studentName?: string }).studentName ?? 'Student'}</p>
                          <p className="text-[10px] text-slate-400">#{appt.studentId?.slice(-4)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium text-slate-700 dark:text-[#EDEDE8]">{fmtDate(appt.scheduledStartTime)}</p>
                      <p className="text-[10px] text-slate-400">{fmt(appt.scheduledStartTime)} – {fmt(appt.scheduledEndTime)}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F8F7F4] dark:bg-[#141C19] text-slate-600 dark:text-[#94A39A]">
                        <TypeIcon size={11} /> {appt.appointmentType?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs text-slate-500 dark:text-[#94A39A] max-w-[140px] truncate">{appt.reason ?? 'General Wellness'}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${cfg.cls}`}>{cfg.label}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {isPending && (
                          <>
                            <button
                              onClick={() => handleDecline(appt.id)}
                              disabled={actionLoading === appt.id + '-decline'}
                              className="px-2.5 py-1 border border-[rgba(0,0,0,0.1)] text-slate-600 dark:text-[#94A39A] rounded-lg text-xs font-medium hover:bg-black/5 transition-colors disabled:opacity-50"
                            >
                              {actionLoading === appt.id + '-decline' ? <Loader2 size={12} className="animate-spin" /> : 'Decline'}
                            </button>
                            <button
                              onClick={() => handleAccept(appt.id)}
                              disabled={actionLoading === appt.id + '-accept'}
                              className="px-2.5 py-1 bg-[#2E5A44] hover:bg-[#234534] text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 flex items-center gap-1"
                            >
                              {actionLoading === appt.id + '-accept' ? <Loader2 size={12} className="animate-spin" /> : 'Accept'}
                            </button>
                          </>
                        )}
                        {isConfirmedVideo && (
                          <button className="px-3 py-1 bg-[#2E5A44] hover:bg-[#234534] text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors">
                            <Video size={11} /> Start Room
                          </button>
                        )}
                        {!isCompleted && appt.status === 'CONFIRMED' && (
                          <button
                            onClick={() => setNotesModal({ id: appt.id, notes: appt.counsellorNotes ?? '' })}
                            className="px-2.5 py-1 border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] text-slate-600 dark:text-[#EDEDE8] rounded-lg text-xs font-medium hover:bg-black/5 transition-colors flex items-center gap-1"
                          >
                            <FileText size={11} /> Complete
                          </button>
                        )}
                        {isCompleted && appt.counsellorNotes && (
                          <span className="text-[11px] text-slate-400 italic truncate max-w-[100px]">{appt.counsellorNotes}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Complete / Notes modal */}
      {notesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 w-full max-w-md shadow-xl border border-[rgba(0,0,0,0.08)]">
            <h2 className="text-base font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-2">Record Session Completion</h2>
            <p className="text-xs text-slate-500 dark:text-[#94A39A] mb-3">Add private clinical observations or post-session guidance.</p>
            <textarea
              value={notesModal.notes}
              onChange={e => setNotesModal(p => p ? { ...p, notes: e.target.value } : null)}
              placeholder="Session notes (optional)…"
              rows={4}
              className="w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] resize-none mb-3"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setNotesModal(null)}
                className="flex-1 py-2 rounded-xl border border-[rgba(0,0,0,0.08)] text-xs font-medium text-slate-600 dark:text-[#94A39A] hover:bg-black/5 min-h-[38px]"
              >
                Cancel
              </button>
              <button
                onClick={() => handleComplete(notesModal.id, notesModal.notes)}
                className="flex-1 py-2 rounded-xl bg-[#2E5A44] hover:bg-[#234534] text-white text-xs font-semibold transition-colors min-h-[38px]"
              >
                Mark Complete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CounsellorAppointmentsPage;
