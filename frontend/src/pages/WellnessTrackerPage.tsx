import { useState, useEffect } from 'react';
import { TrendingUp, Target, Award, Plus, CheckCircle, Circle, Flame, Trash2 } from 'lucide-react';
import { wellnessService, type WellnessGoal } from '../services/wellnessService';
import EmptyState from '../components/common/EmptyState';

const BADGES = [
  { id: '1', name: 'First Reflection', desc: 'Logged first mood check-in', icon: '🌱', unlocked: false },
  { id: '2', name: '7-Day Rhythm',     desc: 'Maintained 7 consecutive days', icon: '🕯️', unlocked: false },
  { id: '3', name: 'Safe Space',       desc: 'Completed first session',       icon: '🕊️', unlocked: false },
  { id: '4', name: 'Intention Setter', desc: 'Created your first goal',       icon: '🎯', unlocked: false },
  { id: '5', name: 'Curious Mind',     desc: 'Read 5 wellness articles',      icon: '📖', unlocked: false },
  { id: '6', name: 'Mindful Month',    desc: '30 days of conscious presence', icon: '🌿', unlocked: false },
];

const inputCls = 'w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 dark:placeholder:text-[#586860] focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] transition-colors';

const WellnessTrackerPage = () => {
  const [goals, setGoals] = useState<WellnessGoal[]>([]);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalDate, setNewGoalDate] = useState('');

  useEffect(() => { setGoals(wellnessService.getGoals()); }, []);

  const addGoal = () => {
    if (!newGoalTitle.trim()) return;
    const goal = wellnessService.addGoal(
      newGoalTitle.trim(),
      newGoalDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    );
    setGoals(prev => [goal, ...prev]);
    setNewGoalTitle(''); setNewGoalDate(''); setShowAddGoal(false);
  };

  const toggleGoal = (id: string) => {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    const updates = {
      status: (goal.status === 'COMPLETED' ? 'ACTIVE' : 'COMPLETED') as WellnessGoal['status'],
      progress: goal.status === 'COMPLETED' ? 50 : 100,
    };
    wellnessService.updateGoal(id, updates);
    setGoals(prev => prev.map(g => g.id === id ? { ...g, ...updates } : g));
  };

  const updateProgress = (id: string, progress: number) => {
    wellnessService.updateGoal(id, { progress });
    setGoals(prev => prev.map(g => g.id === id ? { ...g, progress } : g));
  };

  const deleteGoal = (id: string) => {
    wellnessService.deleteGoal(id);
    setGoals(prev => prev.filter(g => g.id !== id));
  };

  const activeGoals    = goals.filter(g => g.status === 'ACTIVE').length;
  const completedGoals = goals.filter(g => g.status === 'COMPLETED').length;
  const hasGoal        = goals.length > 0;
  const badgesUnlocked = completedGoals > 0 ? [{ ...BADGES[3], unlocked: true }] : [];
  const allBadges      = BADGES.map(b => badgesUnlocked.find(u => u.id === b.id) ?? b);

  const stats = [
    { label: 'Active Intentions', value: activeGoals.toString(), icon: Target },
    { label: 'Completed Goals',  value: completedGoals.toString(), icon: TrendingUp },
    { label: 'Wellness Points',  value: hasGoal ? String(completedGoals * 50) : '0', icon: Flame },
    { label: 'Badges Earned',    value: badgesUnlocked.length.toString(), icon: Award },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-3">
          <TrendingUp size={26} className="text-[#2E5A44] dark:text-[#528D6D]" /> Wellness Tracker
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">
          Nurture positive routines, track personal intentions, and observe your growth.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-white dark:bg-[#18201D] rounded-2xl p-5 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mb-3">
              <Icon size={16} />
            </div>
            <p className="text-2xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">{value}</p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A39A] mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Level */}
      <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">
              Level {Math.floor(completedGoals / 3) + 1} &mdash; {['Seedling 🌱', 'Sapling 🌿', 'Oak 🌳', 'Forest 🌲', 'Grounded Presence 🧘'][Math.min(Math.floor(completedGoals / 3), 4)]}
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-0.5">
              {completedGoals % 3} of 3 milestones to next stage
            </p>
          </div>
          <span className="text-2xl">{['🌱', '🌿', '🌳', '🌲', '🧘'][Math.min(Math.floor(completedGoals / 3), 4)]}</span>
        </div>
        <div className="w-full bg-[#F4F2EC] dark:bg-[#141C19] rounded-full h-2 overflow-hidden">
          <div
            className="bg-[#2E5A44] dark:bg-[#528D6D] h-2 rounded-full transition-all duration-500"
            style={{ width: `${((completedGoals % 3) / 3) * 100}%` }}
          />
        </div>
      </div>

      {/* Goals */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-1.5">
            <Target size={16} className="text-[#2E5A44] dark:text-[#528D6D]" /> Active Intentions
          </h2>
          <button
            onClick={() => setShowAddGoal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs min-h-[36px]"
          >
            <Plus size={14} /> Set Intention
          </button>
        </div>

        {showAddGoal && (
          <div className="bg-white dark:bg-[#18201D] rounded-2xl p-5 border border-[#2E5A44]/30 mb-4 shadow-xs">
            <h3 className="font-serif font-semibold text-sm text-slate-800 dark:text-[#EDEDE8] mb-3">Create New Wellness Intention</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={newGoalTitle}
                onChange={e => setNewGoalTitle(e.target.value)}
                placeholder="e.g. Meditate for 10 minutes before bed"
                className={inputCls}
              />
              <input
                type="date"
                value={newGoalDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setNewGoalDate(e.target.value)}
                className={inputCls}
              />
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddGoal(false)}
                  className="flex-1 py-2 rounded-xl border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] text-xs font-medium text-slate-600 dark:text-[#94A39A] hover:bg-black/5 min-h-[38px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={addGoal}
                  disabled={!newGoalTitle.trim()}
                  className="flex-1 py-2 rounded-xl bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white text-xs font-semibold transition-colors disabled:opacity-40 min-h-[38px]"
                >
                  Save Intention
                </button>
              </div>
            </div>
          </div>
        )}

        {goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No intentions set yet"
            description="Create your first mindful wellness intention to cultivate daily rhythm and gentle consistency."
            actionLabel="Add Your First Intention"
            onAction={() => setShowAddGoal(true)}
          />
        ) : (
          <div className="space-y-2.5">
            {goals.map(goal => (
              <div key={goal.id} className="bg-white dark:bg-[#18201D] rounded-2xl p-4 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleGoal(goal.id)}
                    className="mt-0.5 flex-shrink-0 text-slate-300 dark:text-[#586860] hover:text-[#2E5A44] dark:hover:text-[#528D6D] transition-colors p-0.5"
                    aria-label={goal.status === 'COMPLETED' ? 'Mark active' : 'Mark completed'}
                  >
                    {goal.status === 'COMPLETED'
                      ? <CheckCircle size={20} className="text-[#2E5A44] dark:text-[#528D6D]" />
                      : <Circle size={20} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${goal.status === 'COMPLETED' ? 'line-through text-slate-400 dark:text-[#7A8A82]' : 'text-slate-800 dark:text-[#EDEDE8]'}`}>
                      {goal.title}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-[#7A8A82] mt-0.5">
                      Target: {new Date(goal.targetDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                    <div className="mt-2.5">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-slate-500 dark:text-[#94A39A]">Progress</span>
                        <span className="text-[10px] font-semibold text-[#2E5A44] dark:text-[#528D6D]">{goal.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={goal.progress}
                        onChange={e => updateProgress(goal.id, Number(e.target.value))}
                        disabled={goal.status === 'COMPLETED'}
                        className="w-full h-1.5 rounded-full appearance-none cursor-pointer disabled:opacity-40 accent-[#2E5A44]"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => deleteGoal(goal.id)}
                    className="p-1 rounded-lg hover:bg-[#B35638]/10 text-slate-400 hover:text-[#B35638] transition-colors flex-shrink-0"
                    aria-label="Delete goal"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Badges */}
      <section>
        <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-3 flex items-center gap-1.5">
          <Award size={16} className="text-[#C28E3A]" /> Mindfulness Milestones
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {allBadges.map(badge => (
            <div
              key={badge.id}
              className={`rounded-2xl p-3.5 border text-center transition-all ${
                badge.unlocked
                  ? 'bg-white dark:bg-[#18201D] border-[#C28E3A]/40 shadow-xs'
                  : 'bg-white/40 dark:bg-[#18201D]/40 border-[rgba(0,0,0,0.04)] dark:border-[rgba(255,255,255,0.04)] opacity-40 grayscale'
              }`}
            >
              <div className="text-2xl mb-1.5">{badge.icon}</div>
              <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8] leading-tight">{badge.name}</p>
              <p className="text-[10px] text-slate-400 dark:text-[#7A8A82] mt-0.5 leading-tight">{badge.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WellnessTrackerPage;
