import { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageSquare, Send, ArrowLeft, Loader2, Search,
  Trash2, Smile, Check, CheckCheck, X, Circle,
  Users, CalendarCheck, RefreshCw,
} from 'lucide-react';
import { messagingService, type ConversationDto, type MessageDto } from '../../services/messagingService';
import { appointmentService } from '../../services/appointmentService';
import { useAuth } from '../../context/AuthContext';
import { useAuthReady } from '../../hooks/useAuthReady';
import { formatServerTime, timeAgo, getDateGroup } from '../../utils/dateUtils';

const initials = (name: string) =>
  name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';

const QUICK_EMOJIS = ['🌿', '🙏', '👍', '🤍', '✨'];

// ── Avatar ────────────────────────────────────────────────────────────────────
const Avatar = ({ name, size = 'md', online = false }: {
  name: string; size?: 'sm' | 'md' | 'lg'; online?: boolean;
}) => {
  const sz = size === 'sm' ? 'w-7 h-7 text-[10px]' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-9 h-9 text-xs';
  const dot = size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5';
  return (
    <div className="relative flex-shrink-0">
      <div className={`${sz} rounded-full bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] border border-[#2E5A44]/20 flex items-center justify-center font-bold shadow-xs`}>
        {initials(name)}
      </div>
      {online && (
        <span className={`${dot} bg-[#528D6D] border-2 border-white dark:border-[#18201D] rounded-full absolute bottom-0 right-0`} />
      )}
    </div>
  );
};

// ── CounsellorMessagesPage ─────────────────────────────────────────────────────
const CounsellorMessagesPage = () => {
  const { user } = useAuth();
  const authReady = useAuthReady();

  const [conversations, setConversations] = useState<ConversationDto[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationDto | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Load conversations + auto-inject students from appointments
  const loadConversations = useCallback(async () => {
    if (!authReady) return;
    setLoadingConvs(true);
    try {
      const [convs, appointments] = await Promise.all([
        messagingService.getConversations(),
        appointmentService.getAppointments().catch(() => []),
      ]);

      let merged = [...convs];
      const existingIds = new Set(convs.map(c => c.otherUserId));

      for (const appt of appointments) {
        const studentId = (appt as any).studentId;
        const studentName = (appt as any).studentName ?? (appt as any).student?.fullName;
        if (studentId && studentName && !existingIds.has(studentId) && appt.status !== 'CANCELLED') {
          merged = [
            {
              id: `booked-${studentId}`,
              otherUserId: studentId,
              otherUserName: studentName,
              otherUserRole: 'STUDENT',
              lastMessagePreview: `${appt.status} · ${new Date(appt.scheduledStartTime).toLocaleDateString()}`,
              lastMessageAt: appt.scheduledStartTime,
              unreadCount: 0,
            },
            ...merged,
          ];
          existingIds.add(studentId);
        }
      }

      setConversations(merged);
    } catch {
      setError('Could not load conversations.');
    } finally {
      setLoadingConvs(false);
    }
  }, [authReady]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  const fetchActiveMessages = useCallback(async (conv: ConversationDto, silent = false) => {
    if (conv.id.startsWith('booked-')) {
      setMessages([]);
      return;
    }
    if (!silent) setLoadingMsgs(true);
    else setRefreshing(true);

    try {
      const page = await messagingService.getMessages(conv.id, 0, 50);
      setMessages([...page.content].reverse());
      setConversations(prev => prev.map(c => c.id === conv.id ? { ...c, unreadCount: 0 } : c));
    } catch {
      if (!silent) setError('Could not load messages.');
    } finally {
      setLoadingMsgs(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!activeConv) return;
    fetchActiveMessages(activeConv, false);

    // Poll every 10s while thread is open and tab is visible
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchActiveMessages(activeConv, true);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [activeConv?.id, fetchActiveMessages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !activeConv || sending) return;
    const content = newMessage.trim();
    setNewMessage('');
    setSending(true);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    try {
      const msg = await messagingService.sendMessage(activeConv.otherUserId, content);
      setMessages(prev => [...prev, msg]);
      const realId = msg.conversationId;
      setConversations(prev => prev.map(c =>
        c.otherUserId === activeConv.otherUserId
          ? { ...c, id: realId, lastMessagePreview: content, lastMessageAt: msg.sentAt }
          : c
      ));
      setActiveConv(prev => prev ? { ...prev, id: realId, lastMessagePreview: content, lastMessageAt: msg.sentAt } : null);
    } catch {
      setError('Failed to send message.');
      setNewMessage(content);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  const handleDeleteConversation = async (convId: string) => {
    setDeletingId(convId);
    setShowDeleteConfirm(null);
    try {
      if (!convId.startsWith('booked-')) {
        await messagingService.deleteConversation(convId).catch(() => {});
      }
    } finally {
      setConversations(prev => prev.filter(c => c.id !== convId));
      if (activeConv?.id === convId) setActiveConv(null);
      setDeletingId(null);
    }
  };

  const addEmoji = (emoji: string) => {
    setNewMessage(prev => prev + emoji);
    setShowEmoji(false);
    textareaRef.current?.focus();
  };

  const groupedMessages = () => {
    const groups: { date: string; msgs: MessageDto[] }[] = [];
    for (const msg of messages) {
      const g = getDateGroup(msg.sentAt);
      const last = groups[groups.length - 1];
      if (last && last.date === g) last.msgs.push(msg);
      else groups.push({ date: g, msgs: [msg] });
    }
    return groups;
  };

  const filtered = conversations.filter(c =>
    c.otherUserName.toLowerCase().includes(search.toLowerCase())
  );

  const isBooked = (conv: ConversationDto) => conv.id.startsWith('booked-');
  const studentCount = conversations.filter(c => c.otherUserRole === 'STUDENT' || isBooked(c)).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center border border-[#2E5A44]/20">
              <MessageSquare size={20} />
            </div>
            Student Messages
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">
            Private, encrypted clinical messaging with your students
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 rounded-xl border border-[#2E5A44]/20">
            <Users size={15} className="text-[#2E5A44] dark:text-[#528D6D]" />
            <span className="text-xs font-semibold text-[#2E5A44] dark:text-[#528D6D]">{studentCount} Students</span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 bg-[#C28E3A]/10 rounded-xl border border-[#C28E3A]/20">
            <CalendarCheck size={15} className="text-[#8C6D1F] dark:text-[#D4A347]" />
            <span className="text-xs font-semibold text-[#8C6D1F] dark:text-[#D4A347]">
              {conversations.filter(c => isBooked(c)).length} Booked
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-[#B35638]/10 border border-[#B35638]/20 rounded-xl p-3 text-[#B35638] text-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} aria-label="Dismiss error"><X size={14} /></button>
        </div>
      )}

      {/* Main layout */}
      <div
        className="bg-white dark:bg-[#18201D] rounded-3xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs overflow-hidden flex"
        style={{ height: '74vh' }}
      >
        {/* ── Sidebar ── */}
        <div className={`w-full md:w-80 border-r border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] flex flex-col flex-shrink-0 ${activeConv ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
            <p className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] mb-2.5">Student Chat List</p>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search students…"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] transition-colors"
              />
            </div>
          </div>

          {loadingConvs ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 size={22} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mb-3">
                <Users size={22} />
              </div>
              <p className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8]">No students yet</p>
              <p className="text-[11px] text-slate-400 dark:text-[#7A8A82] mt-1 leading-relaxed">
                Students with appointments will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-[rgba(0,0,0,0.04)] dark:divide-[rgba(255,255,255,0.04)]">
              {filtered.map(conv => (
                <div
                  key={conv.id}
                  className={`group relative transition-colors cursor-pointer ${
                    activeConv?.id === conv.id
                      ? 'bg-[#2E5A44]/10 dark:bg-[#528D6D]/15'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                  onClick={() => setActiveConv(conv)}
                >
                  <div className="px-4 py-3.5 flex items-center gap-3">
                    <Avatar name={conv.otherUserName} online={!isBooked(conv)} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8] truncate">
                            {conv.otherUserName}
                          </p>
                          {isBooked(conv) && (
                            <span className="text-[9px] px-1.5 py-0.5 bg-[#2E5A44]/15 text-[#2E5A44] dark:text-[#528D6D] rounded-full font-bold flex-shrink-0">
                              BOOKED
                            </span>
                          )}
                        </div>
                        {conv.lastMessageAt && (
                          <span className="text-[10px] text-slate-400 dark:text-[#7A8A82] flex-shrink-0">
                            {timeAgo(conv.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-[#94A39A] truncate mt-0.5">
                        {conv.lastMessagePreview ?? 'Tap to start conversation'}
                      </p>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-[#B35638] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); setShowDeleteConfirm(conv.id); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg bg-[#B35638]/10 text-[#B35638] flex items-center justify-center transition-opacity"
                    aria-label="Remove conversation"
                  >
                    {deletingId === conv.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Chat pane ── */}
        <div className={`flex-1 flex flex-col bg-[#FBFBF9] dark:bg-[#111614] ${!activeConv ? 'hidden md:flex' : 'flex'}`}>
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mb-4">
                <MessageSquare size={28} />
              </div>
              <p className="text-slate-700 dark:text-[#EDEDE8] font-serif font-bold text-base">Select a student</p>
              <p className="text-slate-500 dark:text-[#94A39A] text-xs mt-1">Choose a student from the list to view messages or send guidance.</p>
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div className="px-5 py-3.5 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] flex items-center justify-between bg-white dark:bg-[#18201D]">
                <div className="flex items-center gap-3">
                  <button onClick={() => setActiveConv(null)} className="md:hidden p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-slate-500" aria-label="Back">
                    <ArrowLeft size={16} />
                  </button>
                  <Avatar name={activeConv.otherUserName} size="sm" online={!isBooked(activeConv)} />
                  <div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8]">{activeConv.otherUserName}</p>
                    <p className="text-[10px] text-slate-400 dark:text-[#7A8A82] flex items-center gap-1.5">
                      {isBooked(activeConv)
                        ? <><CalendarCheck size={10} className="text-[#528D6D]" /> Appointment booked</>
                        : <><Circle size={6} className="fill-[#528D6D] text-[#528D6D]" /> Student</>
                      }
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => fetchActiveMessages(activeConv, true)}
                  disabled={refreshing}
                  className="p-2 rounded-lg text-slate-400 hover:text-[#2E5A44] dark:hover:text-[#528D6D] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  title="Refresh messages"
                  aria-label="Refresh messages"
                >
                  <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
                {loadingMsgs ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 size={22} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="w-12 h-12 rounded-2xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mb-3">
                      <MessageSquare size={20} />
                    </div>
                    <p className="text-xs font-semibold text-slate-600 dark:text-[#94A39A]">
                      {isBooked(activeConv) ? 'Send your student a welcome message' : 'No messages yet'}
                    </p>
                  </div>
                ) : (
                  groupedMessages().map(({ date, msgs }) => (
                    <div key={date}>
                      <div className="flex items-center gap-3 my-3">
                        <div className="flex-1 h-px bg-[rgba(0,0,0,0.06)] dark:bg-[rgba(255,255,255,0.06)]" />
                        <span className="text-[10px] font-medium text-slate-400 dark:text-[#7A8A82] px-2.5 py-0.5 bg-white dark:bg-[#18201D] rounded-full border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
                          {date}
                        </span>
                        <div className="flex-1 h-px bg-[rgba(0,0,0,0.06)] dark:bg-[rgba(255,255,255,0.06)]" />
                      </div>
                      {msgs.map((msg, i) => {
                        const isMine = msg.senderId === user?.id || (!!activeConv.otherUserId && msg.senderId !== activeConv.otherUserId);
                        const prevMsg = i > 0 ? msgs[i - 1] : null;
                        const prevIsMine = prevMsg
                          ? (prevMsg.senderId === user?.id || (!!activeConv.otherUserId && prevMsg.senderId !== activeConv.otherUserId))
                          : null;
                        const showSenderHeader = prevMsg === null || prevIsMine !== isMine;
                        const senderDisplayName = msg.senderName || activeConv.otherUserName;

                        return (
                          <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${showSenderHeader ? 'mt-3' : 'mt-1'}`}>
                            {!isMine && (
                              <div className="w-7 flex-shrink-0 mr-2 mt-5">
                                {showSenderHeader && <Avatar name={senderDisplayName} size="sm" />}
                              </div>
                            )}
                            <div className={`max-w-[75%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                              {showSenderHeader && (
                                <div className={`flex items-center gap-1.5 mb-1 px-1 ${isMine ? 'flex-row-reverse' : ''}`}>
                                  <span className="text-[11px] font-semibold text-slate-700 dark:text-[#EDEDE8]">
                                    {isMine ? 'You (Counsellor)' : senderDisplayName}
                                  </span>
                                  {!isMine && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#C28E3A]/15 text-[#8C6D1F] dark:text-[#D4A347] font-semibold uppercase tracking-wide">
                                      Student
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap shadow-xs ${
                                isMine
                                  ? 'bg-[#2E5A44] text-white rounded-br-sm'
                                  : 'bg-white dark:bg-[#18201D] text-slate-800 dark:text-[#EDEDE8] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-bl-sm'
                              }`}>
                                {msg.content}
                              </div>
                              <div className={`flex items-center gap-1.5 mt-0.5 px-1 ${isMine ? 'flex-row-reverse' : ''}`}>
                                <span className="text-[9px] text-slate-400 dark:text-[#7A8A82]">
                                  {formatServerTime(msg.sentAt)}
                                </span>
                                {isMine && (
                                  msg.isRead
                                    ? <CheckCheck size={11} className="text-[#528D6D]" />
                                    : <Check size={11} className="text-slate-400" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input area */}
              <div className="px-4 py-3 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] bg-white dark:bg-[#18201D]">
                {showEmoji && (
                  <div className="flex items-center gap-2 mb-2 p-2 bg-[#F8F7F4] dark:bg-[#141C19] rounded-xl border border-[rgba(0,0,0,0.06)]">
                    {QUICK_EMOJIS.map(e => (
                      <button key={e} onClick={() => addEmoji(e)} className="text-lg hover:scale-125 transition-transform">{e}</button>
                    ))}
                    <button onClick={() => setShowEmoji(false)} className="ml-auto text-slate-400 hover:text-slate-600 p-1"><X size={13} /></button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <button
                    onClick={() => setShowEmoji(v => !v)}
                    className="p-2 text-slate-400 hover:text-[#2E5A44] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                    aria-label="Add emoji"
                  >
                    <Smile size={17} />
                  </button>
                  <div className="flex-1 relative">
                    <textarea
                      ref={textareaRef}
                      value={newMessage}
                      onChange={handleTextareaChange}
                      onKeyDown={handleKeyDown}
                      placeholder="Type a message to your student… (Enter to send)"
                      rows={1}
                      className="w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] resize-none"
                      style={{ maxHeight: '120px' }}
                    />
                  </div>
                  <button
                    onClick={handleSend}
                    disabled={!newMessage.trim() || sending}
                    className="p-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white flex items-center justify-center transition-colors disabled:opacity-40 min-h-[40px] min-w-[40px]"
                    aria-label="Send message"
                  >
                    {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4" onClick={() => setShowDeleteConfirm(null)}>
          <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 max-w-sm w-full border border-[rgba(0,0,0,0.08)] shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-1.5">Remove from List?</h3>
            <p className="text-xs text-slate-500 dark:text-[#94A39A] mb-5">
              This will remove this student conversation from your view.
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 py-2 rounded-xl border border-[rgba(0,0,0,0.08)] text-xs font-medium text-slate-600 dark:text-[#94A39A] min-h-[38px]"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteConversation(showDeleteConfirm)}
                className="flex-1 py-2 rounded-xl bg-[#B35638] text-white text-xs font-semibold hover:opacity-90 min-h-[38px]"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CounsellorMessagesPage;
