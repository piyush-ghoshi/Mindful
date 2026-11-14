import { Menu, Search, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import NotificationPanel from '../NotificationPanel';

interface Props { onMenuToggle: () => void; }

const CounsellorTopNav = ({ onMenuToggle }: Props) => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="glass-header border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] z-30 sticky top-0">
      <div className="flex items-center justify-between px-6 h-16">
        {/* Left */}
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuToggle}
            className="md:hidden p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Toggle navigation menu"
          >
            <Menu size={18} className="text-slate-600 dark:text-[#94A39A]" />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-lg font-bold text-slate-800 dark:text-[#EDEDE8] tracking-tight hidden md:block">
              Mindful
            </span>
          </div>
          {/* Search */}
          <div className="relative hidden md:block">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7A8A82]" />
            <input
              type="text"
              placeholder="Search students, clinical notes…"
              className="pl-8 pr-4 py-1.5 bg-[#F8F7F4] dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-full text-xs w-64 focus:outline-none focus:border-[#2E5A44] dark:text-[#EDEDE8] transition-colors"
            />
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2 text-slate-500 dark:text-[#94A39A]">
          <button
            onClick={toggleTheme}
            className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={17} className="text-[#C28E3A]" /> : <Moon size={17} />}
          </button>

          <NotificationPanel key={user?.id || 'counsellor'} />

          <div className="ml-1 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F8F7F4] dark:bg-[#18201D] border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
            <div className="w-6 h-6 rounded-full bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center text-[10px] font-bold">
              {user?.firstName?.[0] ?? 'C'}
            </div>
            <span className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] hidden sm:block">
              Dr. {user?.lastName ?? user?.firstName}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default CounsellorTopNav;
