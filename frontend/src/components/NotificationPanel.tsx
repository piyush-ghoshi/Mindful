import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, X, CheckCheck, CalendarCheck, Heart, MessageSquare, Trophy, AlertTriangle, Loader2 } from 'lucide-react';
import { apiClient } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface Notification {
  id: string;
  title: string;
  message: string;
  notificationType: string;
  status: string; // PENDING, SENT, READ
  createdAt: string;
  readAt?: string;
}

const TYPE_ICON: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  APPOINTMENT: { icon: CalendarCheck, color: 'text-[#2E5A44] dark:text-[#528D6D]', bg: 'bg-[#2E5A44]/10 dark:bg-[#528D6D]/20' },
  MESSAGE:     { icon: MessageSquare, color: 'text-sky-600 dark:text-sky-400',       bg: 'bg-sky-50 dark:bg-sky-950/40'    },
  ACHIEVEMENT: { icon: Trophy,        color: 'text-amber-600 dark:text-amber-400',   bg: 'bg-amber-50 dark:bg-amber-950/40' },
  ALERT:       { icon: AlertTriangle, color: 'text-[#B35638] dark:text-[#E27D60]',   bg: 'bg-[#B35638]/10 dark:bg-[#B35638]/20'  },
  WELLNESS:    { icon: Heart,         color: 'text-teal-600 dark:text-teal-400',     bg: 'bg-teal-50 dark:bg-teal-950/40'  },
  DEFAULT:     { icon: Bell,          color: 'text-[#586860] dark:text-[#94A39A]',   bg: 'bg-black/5 dark:bg-white/5'   },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const NotificationPanel = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [serverUnreadCount, setServerUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Compute unread count scoped strictly to current user's state
  const localUnreadCount = notifications.filter(n => n.status !== 'READ').length;
  const unreadCount = Math.max(serverUnreadCount, localUnreadCount);
  const unreadCountRef = useRef(unreadCount);

  useEffect(() => {
    unreadCountRef.current = unreadCount;
  }, [unreadCount]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    try {
      const data = await apiClient.get<Notification[] | { content?: Notification[]; data?: Notification[] }>('/notifications');
      const list = Array.isArray(data)
        ? data
        : ((data as { content?: Notification[]; data?: Notification[] }).content
            ?? (data as { content?: Notification[]; data?: Notification[] }).data
            ?? []);
      setNotifications(list.slice(0, 20)); // show latest 20
      const activeUnread = list.filter(n => n.status !== 'READ').length;
      setServerUnreadCount(activeUnread);
      unreadCountRef.current = activeUnread;
    } catch {
      // Endpoint may return 404 or empty if no notifications
      setNotifications([]);
      setServerUnreadCount(0);
      unreadCountRef.current = 0;
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Reset notifications immediately when switching user profiles or logging out
  useEffect(() => {
    setNotifications([]);
    setServerUnreadCount(0);
    unreadCountRef.current = 0;

    if (user?.id) {
      fetchNotifications();
    }
  }, [user?.id, fetchNotifications]);

  // Fetch when opened to ensure fresh data
  useEffect(() => {
    if (open && user?.id) {
      fetchNotifications();
    }
  }, [open, user?.id, fetchNotifications]);

  // Poll unread count periodically for the logged-in user
  useEffect(() => {
    if (!user?.id) return;

    const checkCount = async () => {
      if (document.hidden || !user?.id) return; // Don't poll when tab is hidden or user logged out
      try {
        const count = await apiClient.get<number>('/notifications/unread/count');
        if (typeof count === 'number') {
          setServerUnreadCount(count);
          if (count !== unreadCountRef.current) {
            unreadCountRef.current = count;
            fetchNotifications();
          }
        }
      } catch { /* ignore */ }
    };

    // Check once after mount
    const initialTimer = setTimeout(checkCount, 2500);
    // Poll every 60 seconds
    const interval = setInterval(checkCount, 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [user?.id, fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      await apiClient.put(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, status: 'READ', readAt: new Date().toISOString() } : n)
      );
      setServerUnreadCount(prev => Math.max(0, prev - 1));
      unreadCountRef.current = Math.max(0, unreadCountRef.current - 1);
    } catch { /* ignore */ }
  };

  const markAllAsRead = async () => {
    setMarkingAll(true);
    try {
      try {
        await apiClient.put('/notifications/read-all');
      } catch {
        const unread = notifications.filter(n => n.status !== 'READ');
        await Promise.all(unread.map(n => apiClient.put(`/notifications/${n.id}/read`)));
      }
      setNotifications(prev => prev.map(n => ({ ...n, status: 'READ', readAt: new Date().toISOString() })));
      setServerUnreadCount(0);
      unreadCountRef.current = 0;
    } catch { /* ignore */ }
    finally { setMarkingAll(false); }
  };

  const getIconConfig = (type: string) =>
    TYPE_ICON[type?.toUpperCase()] ?? TYPE_ICON.DEFAULT;

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell button */}
      <button
        onClick={() => setOpen(!open)}
        className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5A44]"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
      >
        <Bell size={18} className={`transition-colors duration-200 ${open ? 'text-[#2E5A44] dark:text-[#528D6D]' : ''}`} />
        {/* Unread badge */}
        {unreadCount > 0 && (
          <span 
            className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B35638] text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#FAF8F5] dark:border-[#121615] shadow-xs"
            aria-live="polite"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-84 sm:w-96 rounded-2xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] bg-[#FFFFFF]/98 dark:bg-[#18201D]/98 backdrop-blur-xl shadow-xl overflow-hidden z-50 flex flex-col"
          style={{ maxHeight: '490px' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] flex-shrink-0 bg-[#FAF8F5]/50 dark:bg-[#151C19]/50">
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] text-base tracking-tight">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-[#B35638]/10 text-[#B35638] dark:text-[#E27D60] text-xs font-semibold rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  disabled={markingAll}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-[#2E5A44] dark:text-[#528D6D] hover:bg-[#2E5A44]/10 dark:hover:bg-[#528D6D]/15 transition-colors disabled:opacity-50"
                  title="Mark all as read"
                >
                  {markingAll ? <Loader2 size={12} className="animate-spin" /> : <CheckCheck size={13} />}
                  <span>Mark all read</span>
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-[#8E9E96] hover:text-[#1C2420] dark:hover:text-[#EDEDE8] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                aria-label="Close notifications"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="overflow-y-auto flex-1 divide-y divide-[rgba(0,0,0,0.04)] dark:divide-[rgba(255,255,255,0.04)]">
            {loading && notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <Loader2 size={24} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
                <span className="text-xs text-[#8E9E96]">Loading notifications…</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/20 flex items-center justify-center mb-3 text-[#2E5A44] dark:text-[#528D6D]">
                  <Bell size={20} />
                </div>
                <p className="font-serif font-semibold text-[#1C2420] dark:text-[#EDEDE8] text-base">You are all caught up</p>
                <p className="text-xs text-[#8E9E96] mt-1 max-w-[220px]">
                  No new notifications at this time. Take a mindful pause.
                </p>
              </div>
            ) : (
              <div>
                {notifications.map(n => {
                  const { icon: Icon, color, bg } = getIconConfig(n.notificationType ?? 'DEFAULT');
                  const isUnread = n.status !== 'READ';
                  return (
                    <div
                      key={n.id}
                      onClick={() => isUnread && markAsRead(n.id)}
                      className={`flex gap-3 px-4 py-3.5 cursor-pointer transition-colors ${
                        isUnread
                          ? 'bg-[#2E5A44]/[0.04] dark:bg-[#528D6D]/[0.08] hover:bg-[#2E5A44]/[0.08] dark:hover:bg-[#528D6D]/[0.12]'
                          : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      {/* Icon */}
                      <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <Icon size={16} className={color} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-xs leading-tight ${isUnread ? 'font-semibold text-[#1C2420] dark:text-[#EDEDE8]' : 'font-medium text-[#586860] dark:text-[#94A39A]'}`}>
                            {n.title}
                          </p>
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-[#B35638] flex-shrink-0 mt-1" />
                          )}
                        </div>
                        <p className="text-xs text-[#586860] dark:text-[#94A39A] mt-1 leading-relaxed line-clamp-2">
                          {n.message}
                        </p>
                        <p className="text-[10px] text-[#8E9E96] mt-1.5 font-medium">
                          {timeAgo(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2.5 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] flex-shrink-0 text-center bg-[#FAF8F5]/50 dark:bg-[#151C19]/50">
              <button
                onClick={() => { fetchNotifications(); }}
                className="text-xs font-medium text-[#2E5A44] dark:text-[#528D6D] hover:underline transition-all"
              >
                Refresh notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationPanel;
