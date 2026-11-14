import { useState } from 'react';
import { moodService } from '../services/moodService';
import type { MoodEntry } from '../types';
import { BookOpen, Calendar, ChevronDown, ChevronUp, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/common/EmptyState';

const EMOTIONS = [
  { id: 'happy',   emoji: '😊', label: 'Joyful'   },
  { id: 'calm',    emoji: '😌', label: 'Serene'   },
  { id: 'neutral', emoji: '😐', label: 'Balanced' },
  { id: 'anxious', emoji: '😰', label: 'Anxious'  },
  { id: 'sad',     emoji: '😢', label: 'Tender'   },
  { id: 'stressed',emoji: '😫', label: 'Weary'    },
  { id: 'angry',   emoji: '😠', label: 'Restless' },
  { id: 'excited', emoji: '🤩', label: 'Inspired' },
];

const MOOD_DESCRIPTIONS: Record<number, string> = {
  1: 'Very Low — Seeking comfort',
  2: 'Low — Feeling heavy',
  3: 'Somewhat Low — Low energy',
  4: 'Subdued — A bit foggy',
  5: 'Neutral — Centered',
  6: 'Fair — Steady',
  7: 'Good — Calmly content',
  8: 'Very Good — Uplifted',
  9: 'Joyful — Flowing easily',
  10: 'Thriving — Deeply grounded',
};

const inputStyles =
  'w-full bg-[#FBFBF9] dark:bg-[#111614] border border-[rgba(30,41,35,0.12)] dark:border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-sm text-[#1C2420] dark:text-[#EDEDE8] placeholder:text-[#8E9E96] focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] transition-colors duration-200';

const MoodJournalPage = () => {
  const { showToast } = useToast();

  const [moodRating, setMoodRating] = useState(7);
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const [energyLevel, setEnergyLevel] = useState(3);
  const [sleepQuality, setSleepQuality] = useState(3);
  const [journalText, setJournalText] = useState('');
  const [triggers, setTriggers] = useState('');
  const [activities, setActivities] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState('');

  const [history, setHistory] = useState<MoodEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const toggleEmotion = (id: string) => {
    setSelectedEmotions((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
    if (fieldError) setFieldError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmotions.length) {
      setFieldError('Please select at least one emotional state that reflects you right now.');
      return;
    }

    try {
      setSubmitting(true);
      setFieldError('');

      const backendRating = Math.max(1, Math.min(5, Math.round(moodRating / 2)));
      await moodService.recordMoodEntry({
        moodRating: backendRating,
        emotions: selectedEmotions,
        energyLevel,
        sleepQuality,
        journalText: journalText.trim() || undefined,
        triggers: triggers.split(',').map((t) => t.trim()).filter(Boolean),
        activities: activities.split(',').map((a) => a.trim()).filter(Boolean),
        recordedAt: new Date().toISOString(),
      });

      showToast('Your reflection has been gently saved to your journal.', 'success');
      setSelectedEmotions([]);
      setJournalText('');
      setTriggers('');
      setActivities('');
      setMoodRating(7);
      setEnergyLevel(3);
      setSleepQuality(3);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to save mood entry';
      setFieldError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const loadHistory = async () => {
    if (showHistory) {
      setShowHistory(false);
      return;
    }
    try {
      setLoadingHistory(true);
      const res = await moodService.getMoodHistory(30);
      setHistory(
        (res.entries ?? []).map((e) => ({
          ...e,
          moodRating: e.moodRating * 2,
        }))
      );
      setShowHistory(true);
    } catch {
      setHistory([]);
      setShowHistory(true);
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] flex items-center gap-3">
            <BookOpen size={28} className="text-[#2E5A44] dark:text-[#528D6D]" />
            Mindful Journal
          </h1>
          <p className="text-sm text-[#586860] dark:text-[#94A39A] mt-1 max-w-prose">
            A quiet space to honor how you are feeling, release mental clutter, and recognize patterns.
          </p>
        </div>

        <button
          type="button"
          onClick={loadHistory}
          disabled={loadingHistory}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[rgba(30,41,35,0.12)] dark:border-[rgba(255,255,255,0.12)] hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] text-xs font-semibold text-[#1C2420] dark:text-[#EDEDE8] transition-colors"
        >
          {loadingHistory ? (
            <Loader2 size={14} className="animate-spin text-[#2E5A44]" />
          ) : (
            <Calendar size={14} />
          )}
          <span>{showHistory ? 'Hide Journal Log' : 'View Past Entries'}</span>
          {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* ── Historical Log (Collapsible) ── */}
      {showHistory && (
        <div className="mindful-card p-6 space-y-4 animate-in fade-in duration-300">
          <h2 className="text-base font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] flex items-center gap-2">
            <Sparkles size={16} className="text-[#2E5A44] dark:text-[#528D6D]" />
            Past 30 Days Check-ins
          </h2>

          {history.length === 0 ? (
            <EmptyState
              title="No reflections recorded yet"
              description="Your previous entries will appear here once you log your thoughts."
            />
          ) : (
            <div className="divide-y divide-[rgba(30,41,35,0.06)] dark:divide-[rgba(255,255,255,0.06)]">
              {history.map((entry) => (
                <div key={entry.id} className="py-3.5 space-y-1.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#8E9E96]">
                      {new Date(entry.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="text-xs font-semibold text-[#2E5A44] dark:text-[#528D6D] bg-[#EBF2ED] dark:bg-[#222B27] px-2.5 py-0.5 rounded-full">
                      Score: {entry.moodRating}/10
                    </span>
                  </div>
                  {entry.emotions && entry.emotions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.emotions.map((em) => (
                        <span
                          key={em}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F4F2EC] dark:bg-[#1F2925] text-[#586860] dark:text-[#94A39A]"
                        >
                          {em}
                        </span>
                      ))}
                    </div>
                  )}
                  {entry.journalText && (
                    <p className="text-xs text-[#1C2420] dark:text-[#EDEDE8] italic">
                      "{entry.journalText}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Journal Form ── */}
      <div className="mindful-card p-6 sm:p-8 space-y-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section 1: Mood Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
                Overall Emotional Well-being
              </label>
              <span className="text-xs font-medium text-[#2E5A44] dark:text-[#528D6D] bg-[#EBF2ED] dark:bg-[#222B27] px-3 py-1 rounded-full">
                {MOOD_DESCRIPTIONS[moodRating]} ({moodRating}/10)
              </span>
            </div>

            <input
              type="range"
              min={1}
              max={10}
              value={moodRating}
              onChange={(e) => setMoodRating(Number(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer bg-[#EBF2ED] dark:bg-[#222B27] accent-[#2E5A44]"
            />
            <div className="flex justify-between text-[11px] text-[#8E9E96]">
              <span>Tender / Overwhelmed (1)</span>
              <span>Centered (5)</span>
              <span>Grounded / Joyful (10)</span>
            </div>
          </div>

          {/* Section 2: Emotion Selector */}
          <div className="space-y-3">
            <label className="text-sm font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] block">
              What feelings are present right now?
              <span className="block text-xs font-sans font-normal text-[#8E9E96] mt-0.5">
                Select any that resonate with your current moment.
              </span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {EMOTIONS.map(({ id, emoji, label }) => {
                const isSelected = selectedEmotions.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleEmotion(id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all duration-200 min-h-[48px] ${
                      isSelected
                        ? 'border-[#2E5A44] bg-[#EBF2ED] dark:bg-[#222B27] dark:border-[#528D6D]'
                        : 'border-[rgba(30,41,35,0.08)] dark:border-[rgba(255,255,255,0.08)] bg-white dark:bg-[#18201D] hover:border-[#2E5A44]/40'
                    }`}
                  >
                    <span className="text-xl flex-shrink-0">{emoji}</span>
                    <span
                      className={`text-xs font-medium ${
                        isSelected
                          ? 'text-[#2E5A44] dark:text-[#528D6D] font-semibold'
                          : 'text-[#586860] dark:text-[#94A39A]'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>

            {fieldError && (
              <p className="text-xs text-[#B35638] dark:text-[#E27D60] font-medium pt-1">
                {fieldError}
              </p>
            )}
          </div>

          {/* Section 3: Energy & Sleep Balance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            {/* Energy */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8E9E96]">
                  Energy Level
                </label>
                <span className="text-xs font-medium text-[#2E5A44] dark:text-[#528D6D]">
                  {['Depleted', 'Low', 'Balanced', 'Vibrant', 'Abundant'][energyLevel - 1]}
                </span>
              </div>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setEnergyLevel(level)}
                    className={`flex-1 h-9 rounded-lg text-xs font-semibold transition-all duration-200 ${
                      level <= energyLevel
                        ? 'bg-[#2E5A44] text-white'
                        : 'bg-[#F4F2EC] dark:bg-[#111614] text-[#8E9E96] hover:bg-[#EBF2ED]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Sleep */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8E9E96]">
                  Sleep Restfulness
                </label>
                <span className="text-xs font-medium text-[#2E5A44] dark:text-[#528D6D]">
                  {['Restless', 'Broken', 'Adequate', 'Sound', 'Deeply Restored'][sleepQuality - 1]}
                </span>
              </div>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSleepQuality(level)}
                    className={`flex-1 h-9 rounded-lg text-xs font-semibold transition-all duration-200 ${
                      level <= sleepQuality
                        ? 'bg-[#2E5A44] text-white'
                        : 'bg-[#F4F2EC] dark:bg-[#111614] text-[#8E9E96] hover:bg-[#EBF2ED]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4: Journal Reflections */}
          <div className="space-y-2">
            <label className="text-sm font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] block">
              Personal Reflections
              <span className="block text-xs font-sans font-normal text-[#8E9E96] mt-0.5">
                Optional: Anything on your mind that you would like to gently release.
              </span>
            </label>
            <textarea
              value={journalText}
              onChange={(e) => setJournalText(e.target.value)}
              placeholder="What are your thoughts or reflections today?"
              rows={4}
              maxLength={500}
              className={`${inputStyles} resize-none`}
            />
            <div className="flex justify-end text-[11px] text-[#8E9E96]">
              {journalText.length}/500
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#2E5A44] hover:bg-[#244836] text-white text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-xs min-h-[48px]"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Saving gently...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Record Mood Entry</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MoodJournalPage;
