import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MessageSquare, Send, ArrowLeft, Loader2, Search,
  Trash2, Smile, Check, CheckCheck, X, RefreshCw,
} from 'lucide-react';
import { messagingService, type ConversationDto, type MessageDto } from '../services/messagingService';
import { apiClient } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useAuthReady } from '../hooks/useAuthReady';
import { appointmentService } from '../services/appointmentService';
import { formatServerTime, timeAgo, getDateGroup } from '../utils/dateUtils';

const initials = (name: string) =>
  name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';

const QUICK_EMOJIS = ['🌿', '🙏', '👍', '🤍', '✨'];

// ── Avatar ────────────────────────────────────────────────────────────────────
const Avatar = ({ name, size = 'md', online = false }: { name: string; size?: 'sm' | 'md' | 'lg'; online?: boolean }) => {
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

// ── MessagesPage ──────────────────────────────────────────────────────────────
const MessagesPage = () => {
  const { user } = useAuth();
  const authReady = useAuthReady();
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get('userId');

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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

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
        const counsellorId = (appt as any).counsellorId;
        const counsellorName = (appt as any).counsellorName ?? (appt as any).counsellor?.fullName ?? 'Your Counsellor';
        if (counsellorId && !existingIds.has(counsellorId) && appt.status !== 'CANCELLED') {
          merged = [
            {
              id: `booked-${counsellorId}`,
              otherUserId: counsellorId,
              otherUserName: counsellorName,
              otherUserRole: 'COUNSELLOR',
              lastMessagePreview: `Appointment: ${new Date(appt.scheduledStartTime).toLocaleDateString()}`,
              lastMessageAt: appt.scheduledStartTime,
              unreadCount: 0,
            },
            ...merged,
          ];
          existingIds.add(counsellorId);
        }
      }

      setConversations(merged);

      if (targetUserId) {
        const existing = merged.find(c => c.otherUserId === targetUserId);
        if (existing) {
          setActiveConv(existing);
        } else {
          try {
            const otherUser = await apiClient.get<any>(`/users/${targetUserId}`);
            const tempConv: ConversationDto = {
              id: 'temp-' + targetUserId,
              otherUserId: targetUserId,
              otherUserName: `${otherUser.firstName} ${otherUser.lastName}`,
              otherUserRole: otherUser.role,
              lastMessagePreview: null,
              lastMessageAt: null,
              unreadCount: 0,
            };
            setConversations(prev => [tempConv, ...prev.filter(c => c.otherUserId !== targetUserId)]);
            setActiveConv(tempConv);
          } catch {
            setError('Could not connect with counsellor.');
          }
        }
      }
    } catch {
      setError('Could not load conversations.');
    } finally {
      setLoadingConvs(false);
    }
  }, [authReady, targetUserId]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  const fetchActiveMessages = useCallback(async (conv: ConversationDto, silent = false) => {
    if (conv.id.startsWith('temp-') || conv.id.startsWith('booked-')) {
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
      const realConvId = msg.conversationId;
      setConversations(prev => prev.map(c =>
        c.otherUserId === activeConv.otherUserId
          ? { ...c, id: realConvId, lastMessagePreview: content, lastMessageAt: msg.sentAt }
          : c
      ));
      setActiveConv(prev => prev ? { ...prev, id: realConvId, lastMessagePreview: content, lastMessageAt: msg.sentAt } : null);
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
    setShowDeleteConfirm(null);
    try {
      if (!convId.startsWith('temp-') && !convId.startsWith('booked-')) {
        await messagingService.deleteConversation(convId).catch(() => {});
      }
    } finally {
      setConversations(prev => prev.filter(c => c.id !== convId));
      if (activeConv?.id === convId) setActiveConv(null);
    }
  };

  const addEmoji = (emoji: string) => {
    setNewMessage(prev => prev + emoji);
    setShowEmoji(false);
    textareaRef.current?.focus();
  };

  const filteredConvs = conversations.filter(c =>
    c.otherUserName.toLowerCase().includes(search.toLowerCase())
  );

  const groupedMessages = () => {
    const groups: { date: string; msgs: MessageDto[] }[] = [];
    messages.forEach(msg => {
      const date = getDateGroup(msg.sentAt);
      const last = groups[groups.length - 1];
      if (last && last.date === date) last.msgs.push(msg);
      else groups.push({ date, msgs: [msg] });
    });
    return groups;
  };

  const getOtherRoleLabel = (role?: string | null) =>
    role === 'COUNSELLOR' ? 'Counsellor' : role === 'ADMIN' ? 'Admin' : 'Student';

  return (
    <div className="h-[calc(100vh-85px)] flex flex-col">
      {error && (
        <div className="mb-3 p-3 rounded-xl bg-[#B35638]/10 border border-[#B35638]/20 text-[#B35638] text-xs flex justify-between items-center">
          <span>{error}</span>
          <button onClick={() => setError('')} className="p-1" aria-label="Dismiss error"><X size={13} /></button>
        </div>
      )}

      <div className="flex-1 flex bg-white dark:bg-[#18201D] rounded-3xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs overflow-hidden">

        {/* ── Left column: Conversation list ── */}
        <div className={`w-full md:w-80 border-r border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] flex flex-col ${activeConv ? 'hidden md:flex' : 'flex'}`}>
          {/* Header */}
          <div className="p-4 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
            <h1 className="text-lg font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">Encrypted Messages</h1>
            <p className="text-[11px] text-slate-500 dark:text-[#94A39A] mt-0.5">Private communication with your counsellors</p>
            <div className="relative mt-3">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search conversations…"
                className="w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] transition-colors"
              />
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[rgba(0,0,0,0.04)] dark:divide-[rgba(255,255,255,0.04)]">
            {loadingConvs ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 size={20} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
              </div>
            ) : filteredConvs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 dark:text-[#7A8A82]">
                No active conversations found.
              </div>
            ) : (
              filteredConvs.map(conv => {
                const isSelected = activeConv?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => setActiveConv(conv)}
                    className={`flex items-center gap-3 p-3.5 cursor-pointer transition-colors group relative ${
                      isSelected
                        ? 'bg-[#2E5A44]/10 dark:bg-[#528D6D]/15'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <Avatar name={conv.otherUserName} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8] truncate">
                          {conv.otherUserName}
                        </p>
                        {conv.lastMessageAt && (
                          <span className="text-[10px] text-slate-400 dark:text-[#7A8A82]">
                            {timeAgo(conv.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-[#94A39A] truncate">
                        {conv.lastMessagePreview ?? 'Start conversation…'}
                      </p>
                    </div>

                    {conv.unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-[#B35638] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}

                    <button
                      onClick={e => { e.stopPropagation(); setShowDeleteConfirm(conv.id); }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-[#B35638] transition-opacity"
                      aria-label="Delete thread"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── Right column: Chat area ── */}
        <div className={`flex-1 flex flex-col bg-[#FBFBF9] dark:bg-[#111614] ${!activeConv ? 'hidden md:flex' : 'flex'}`}>
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-12 h-12 rounded-2xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mb-3">
                <MessageSquare size={22} />
              </div>
              <h2 className="text-base font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">Direct Messaging</h2>
              <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1 max-w-sm">
                Select a conversation on the left to review past messages or coordinate session details.
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="p-3.5 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] bg-white dark:bg-[#18201D] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveConv(null)}
                    className="md:hidden p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                    aria-label="Back"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <Avatar name={activeConv.otherUserName} size="sm" />
                  <div>
                    <h2 className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8]">
                      {activeConv.otherUserName}
                    </h2>
                    <p className="text-[10px] text-slate-400 dark:text-[#7A8A82]">
                      {activeConv.otherUserRole === 'COUNSELLOR' ? 'Licensed Counsellor' : 'Student'}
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

              {/* Messages area */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                {loadingMsgs ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 size={20} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <p className="text-xs text-slate-500 dark:text-[#94A39A]">No prior messages.</p>
                    <p className="text-[11px] text-slate-400 dark:text-[#7A8A82] mt-0.5">Send a message to open your dialogue.</p>
                  </div>
                ) : (
                  groupedMessages().map(({ date, msgs }) => (
                    <div key={date}>
                      <div className="flex items-center gap-2 my-3">
                        <div className="flex-1 h-px bg-[rgba(0,0,0,0.06)] dark:bg-[rgba(255,255,255,0.06)]" />
                        <span className="text-[10px] text-slate-400 dark:text-[#7A8A82] px-2 py-0.5 bg-white dark:bg-[#18201D] rounded-full border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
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
                        const senderRoleLabel = getOtherRoleLabel(msg.senderRole ?? activeConv.otherUserRole);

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
                                    {isMine ? 'You' : senderDisplayName}
                                  </span>
                                  {!isMine && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] font-semibold uppercase tracking-wide">
                                      {senderRoleLabel}
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                                isMine
                                  ? 'bg-[#2E5A44] text-white rounded-br-sm shadow-xs'
                                  : 'bg-white dark:bg-[#18201D] text-slate-800 dark:text-[#EDEDE8] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-bl-sm shadow-xs'
                              }`}>
                                {msg.content}
                              </div>
                              <div className={`flex items-center gap-1 mt-0.5 px-1 ${isMine ? 'flex-row-reverse' : ''}`}>
                                <span className="text-[9px] text-slate-400 dark:text-[#7A8A82]">{formatServerTime(msg.sentAt)}</span>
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

              {/* Input row */}
              <div className="p-3 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] bg-white dark:bg-[#18201D]">
                {showEmoji && (
                  <div className="flex items-center gap-2 mb-2 p-2 bg-[#F8F7F4] dark:bg-[#141C19] rounded-xl border border-[rgba(0,0,0,0.06)]">
                    {QUICK_EMOJIS.map(e => (
                      <button key={e} onClick={() => addEmoji(e)} className="text-lg hover:scale-125 transition-transform">
                        {e}
                      </button>
                    ))}
                    <button onClick={() => setShowEmoji(false)} className="ml-auto text-slate-400 hover:text-slate-600 p-1">
                      <X size={13} />
                    </button>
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

                  <textarea
                    ref={textareaRef}
                    value={newMessage}
                    onChange={handleTextareaChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message… (Enter to send)"
                    rows={1}
                    className="flex-1 bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] resize-none"
                    style={{ maxHeight: '100px' }}
                  />

                  <button
                    onClick={handleSend}
                    disabled={!newMessage.trim() || sending}
                    className="p-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white disabled:opacity-40 transition-colors flex-shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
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
            <h3 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-1.5">Delete Conversation</h3>
            <p className="text-xs text-slate-500 dark:text-[#94A39A] mb-5">
              This will remove this conversation from your list.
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
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagesPage;
