import { useState, useEffect } from 'react';
import { Users, Plus, MessageCircle, ChevronLeft, Loader2, Trash2, Send } from 'lucide-react';
import { forumService, type ForumPostDto, type ForumCommentDto } from '../services/forumService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FORUM_CATEGORIES } from '../constants';
import EmptyState from '../components/common/EmptyState';
import SkeletonLoader from '../components/common/SkeletonLoader';

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// ── Create Post Modal ─────────────────────────────────────────────────────────
const CreatePostModal = ({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (post: ForumPostDto) => void;
}) => {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Please provide both a title and reflection content.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const post = await forumService.createPost({ title, content, category: category || undefined, anonymous });
      showToast('Post shared with the community.', 'success');
      onCreated(post);
    } catch {
      setError('Failed to share post. Please try again.');
      showToast('Failed to share post.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = 'w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] transition-colors';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 sm:p-8 w-full max-w-lg shadow-xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)]">
        <h2 className="text-xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-4">Start a Mindful Conversation</h2>
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#B35638]/10 border border-[#B35638]/20 text-[#B35638] text-xs">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Discussion Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="What would you like to reflect on?"
              maxLength={255}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Content</label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Share your thoughts, experiences, or gentle inquiries…"
              rows={4}
              className={`${inputCls} resize-none`}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className={inputCls}>
              <option value="">Select a theme (optional)</option>
              {FORUM_CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-600 dark:text-[#94A39A]">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={e => setAnonymous(e.target.checked)}
              className="w-4 h-4 rounded accent-[#2E5A44]"
            />
            <span>Post anonymously to the student community</span>
          </label>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] text-xs font-medium text-slate-600 dark:text-[#94A39A] hover:bg-black/5 transition-colors min-h-[42px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white text-xs font-semibold transition-colors disabled:opacity-50 min-h-[42px] flex items-center justify-center gap-1.5"
            >
              {submitting ? <Loader2 size={15} className="animate-spin" /> : null}
              <span>{submitting ? 'Sharing…' : 'Publish Reflection'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Post Detail View ──────────────────────────────────────────────────────────
const PostDetail = ({
  post,
  onBack,
  onDelete,
  currentUserId,
}: {
  post: ForumPostDto;
  onBack: () => void;
  onDelete: (postId: string) => void;
  currentUserId: string;
}) => {
  const { showToast } = useToast();
  const [comments, setComments] = useState<ForumCommentDto[]>(post.comments ?? []);
  const [newComment, setNewComment] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(!post.comments);

  useEffect(() => {
    if (post.comments) return;
    forumService.getPost(post.id)
      .then(full => setComments(full.comments ?? []))
      .finally(() => setLoading(false));
  }, [post.id, post.comments]);

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      const comment = await forumService.addComment(post.id, newComment.trim(), anonymous);
      setComments(prev => [...prev, comment]);
      setNewComment('');
      showToast('Comment posted.', 'success');
    } catch {
      showToast('Could not post comment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await forumService.deleteComment(commentId);
      setComments(prev => prev.filter(c => c.id !== commentId));
      showToast('Comment deleted.', 'info');
    } catch {
      showToast('Could not delete comment.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-[#94A39A] hover:text-[#2E5A44] dark:hover:text-[#528D6D] transition-colors"
      >
        <ChevronLeft size={15} /> Back to Community Forum
      </button>

      {/* Post */}
      <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 sm:p-8 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1">
            {post.category && (
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider mb-2.5 bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D]">
                {FORUM_CATEGORIES.find(c => c.id === post.category)?.label ?? post.category}
              </span>
            )}
            <h1 className="text-2xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] leading-tight">{post.title}</h1>
            <p className="text-xs text-slate-400 dark:text-[#7A8A82] mt-1">
              {post.isAnonymous ? 'Anonymous Member' : (post.authorName ?? 'Community Member')} &middot; {timeAgo(post.createdAt)}
            </p>
          </div>
          {post.authorId === currentUserId && (
            <button
              onClick={() => onDelete(post.id)}
              className="p-1.5 rounded-lg hover:bg-[#B35638]/10 text-slate-400 hover:text-[#B35638] transition-colors"
              aria-label="Delete post"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
        <p className="text-slate-700 dark:text-[#EDEDE8] leading-relaxed whitespace-pre-wrap text-sm">{post.content}</p>
        <div className="flex items-center gap-4 mt-5 pt-3.5 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] text-xs text-slate-500 dark:text-[#94A39A]">
          <span className="flex items-center gap-1.5"><MessageCircle size={13} />{comments.length} reflections</span>
        </div>
      </div>

      {/* Comments */}
      <div className="space-y-3">
        <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">Community Responses</h2>
        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 size={20} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
          </div>
        ) : comments.length === 0 ? (
          <div className="bg-white dark:bg-[#18201D] rounded-xl p-6 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] text-center">
            <p className="text-slate-400 dark:text-[#7A8A82] text-xs">No responses yet. Share a compassionate note.</p>
          </div>
        ) : (
          comments.map(comment => (
            <div
              key={comment.id}
              className="bg-white dark:bg-[#18201D] rounded-xl p-4 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] flex gap-3"
            >
              <div className="w-7 h-7 rounded-full bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                {comment.isAnonymous ? '?' : (comment.authorName?.[0] ?? '?')}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8]">
                    {comment.isAnonymous ? 'Anonymous' : (comment.authorName ?? 'Member')}
                    <span className="text-[10px] font-normal text-slate-400 dark:text-[#7A8A82] ml-2">{timeAgo(comment.createdAt)}</span>
                  </p>
                  {comment.authorId === currentUserId && (
                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="p-1 rounded hover:bg-[#B35638]/10 text-slate-400 hover:text-[#B35638] transition-colors"
                      aria-label="Delete comment"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-[#B0BCB6] mt-1 leading-relaxed">{comment.content}</p>
              </div>
            </div>
          ))
        )}

        {/* Add comment */}
        <form onSubmit={handleComment} className="bg-white dark:bg-[#18201D] rounded-xl p-4 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)]">
          <textarea
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            placeholder="Share a thoughtful, empathetic reply…"
            rows={2}
            className="w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-4 py-2.5 text-xs text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] resize-none transition-colors mb-2.5"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-[#94A39A]">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={e => setAnonymous(e.target.checked)}
                className="w-3.5 h-3.5 rounded accent-[#2E5A44]"
              />
              <span>Reply anonymously</span>
            </label>
            <button
              type="submit"
              disabled={!newComment.trim() || submitting}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 min-h-[36px]"
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              <span>Reply</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Main Forum Page ───────────────────────────────────────────────────────────
const ForumPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [posts, setPosts] = useState<ForumPostDto[]>([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedPost, setSelectedPost] = useState<ForumPostDto | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadPosts = (cat: string, pg: number) => {
    setLoading(true);
    forumService.getPosts(cat || undefined, pg)
      .then(res => {
        setPosts(res.content);
        setTotalPages(res.totalPages);
      })
      .catch(() => setError('Could not load forum discussions.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadPosts(activeCategory, page); }, [activeCategory, page]);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    setPage(0);
  };

  const handlePostCreated = (post: ForumPostDto) => {
    setPosts(prev => [post, ...prev]);
    setShowCreate(false);
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await forumService.deletePost(postId);
      setPosts(prev => prev.filter(p => p.id !== postId));
      setSelectedPost(null);
      showToast('Discussion deleted.', 'info');
    } catch {
      showToast('Failed to delete discussion.', 'error');
    }
  };

  if (selectedPost) {
    return (
      <PostDetail
        post={selectedPost}
        onBack={() => setSelectedPost(null)}
        onDelete={handleDeletePost}
        currentUserId={user?.id ?? ''}
      />
    );
  }

  return (
    <div className="space-y-6">
      {showCreate && (
        <CreatePostModal
          onClose={() => setShowCreate(false)}
          onCreated={handlePostCreated}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-3">
            <Users size={26} className="text-[#2E5A44] dark:text-[#528D6D]" /> Community Sanctuary
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">
            A safe, non-judgmental space to connect, share vulnerability, and receive peer kindness.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white rounded-xl font-semibold text-xs transition-colors shadow-xs min-h-[38px]"
        >
          <Plus size={15} /> New Discussion
        </button>
      </div>

      {/* Category filters */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => handleCategoryChange('')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border min-h-[34px] ${
            activeCategory === ''
              ? 'bg-[#2E5A44] text-white border-[#2E5A44] dark:bg-[#528D6D] dark:border-[#528D6D]'
              : 'bg-white dark:bg-[#18201D] border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] text-slate-600 dark:text-[#94A39A] hover:border-[#2E5A44]'
          }`}
        >
          All Topics
        </button>
        {FORUM_CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => handleCategoryChange(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border min-h-[34px] ${
              activeCategory === cat.id
                ? 'bg-[#2E5A44] text-white border-[#2E5A44] dark:bg-[#528D6D] dark:border-[#528D6D]'
                : 'bg-white dark:bg-[#18201D] border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] text-slate-600 dark:text-[#94A39A] hover:border-[#2E5A44]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-[#B35638]/10 border border-[#B35638]/20 rounded-xl p-3 text-[#B35638] text-xs">
          {error}
        </div>
      )}

      {/* Posts */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white dark:bg-[#18201D] rounded-2xl p-5 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] space-y-2.5">
              <SkeletonLoader width="80px" height="16px" rounded="rounded-full" />
              <SkeletonLoader width="60%" height="18px" rounded="rounded-md" />
              <SkeletonLoader width="90%" height="14px" rounded="rounded-md" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No discussions yet"
          description="Be the first to share an open reflection or question with the mindful community."
          actionLabel="Start a Conversation"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <div className="space-y-3">
          {posts.map(post => (
            <button
              key={post.id}
              onClick={() => setSelectedPost(post)}
              className="w-full text-left bg-white dark:bg-[#18201D] rounded-2xl p-5 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] hover:border-[#2E5A44] dark:hover:border-[#528D6D] hover:shadow-xs transition-all block"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    {post.category && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D]">
                        {FORUM_CATEGORIES.find(c => c.id === post.category)?.label ?? post.category}
                      </span>
                    )}
                    {post.isAnonymous && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F4F2EC] dark:bg-[#141C19] text-slate-500 dark:text-[#7A8A82]">
                        Anonymous
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-[#EDEDE8] mb-1">{post.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-[#94A39A] line-clamp-2 leading-relaxed">{post.content}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-400 dark:text-[#7A8A82]">
                <span>{post.isAnonymous ? 'Anonymous' : (post.authorName ?? 'Community Member')}</span>
                <span>&middot;</span>
                <span>{timeAgo(post.createdAt)}</span>
                <span>&middot;</span>
                <span className="flex items-center gap-1"><MessageCircle size={11} />{post.commentCount} responses</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-3.5 py-1.5 rounded-xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] text-xs font-medium text-slate-600 dark:text-[#EDEDE8] hover:bg-black/5 disabled:opacity-40 transition-colors min-h-[36px]"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500 dark:text-[#94A39A]">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="px-3.5 py-1.5 rounded-xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] text-xs font-medium text-slate-600 dark:text-[#EDEDE8] hover:bg-black/5 disabled:opacity-40 transition-colors min-h-[36px]"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ForumPage;
