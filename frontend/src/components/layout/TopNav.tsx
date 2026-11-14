import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, Sun, Moon, ChevronDown, User, Settings, LogOut, Heart } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import NotificationPanel from '../NotificationPanel';

interface TopNavProps {
  onMenuToggle: () => void;
}

const NAV_LINKS = [
  { to: '/dashboard',        label: 'Dashboard' },
  { to: '/resources',        label: 'Resources' },
  { to: '/mood-journal',     label: 'Journal' },
  { to: '/wellness-tracker', label: 'Tracker' },
  { to: '/about',            label: 'About' },
];

const TopNav = ({ onMenuToggle }: TopNavProps) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropOpen, setDropOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    setDropOpen(false);
    await logout();
    navigate('/login');
  };

  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || 'ME';

  return (
    <header className="sticky top-0 z-30 glass-header transition-colors duration-300">
      <div className="flex items-center justify-between px-4 sm:px-6 h-16 max-w-[1440px] mx-auto">
        {/* Left: Hamburger (mobile) + Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuToggle}
            className="md:hidden p-2.5 rounded-xl hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] text-[#586860] dark:text-[#94A39A] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>

          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-[#EBF2ED] dark:bg-[#222B27] flex items-center justify-center text-[#2E5A44] dark:text-[#528D6D] group-hover:scale-105 transition-transform duration-300">
              <Heart size={18} className="fill-[#2E5A44]/20 dark:fill-[#528D6D]/30" />
            </div>
            <span className="font-serif text-xl font-bold tracking-tight text-[#1C2420] dark:text-[#EDEDE8]">
              Mindful
            </span>
          </Link>
        </div>

        {/* Center: Navigation Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-1 bg-[#F4F2EC] dark:bg-[#18201D] rounded-xl p-1 border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
          {NAV_LINKS.map(({ to, label }) => {
            const active = location.pathname === to || location.pathname.startsWith(to + '/');
            return (
              <Link
                key={to}
                to={to}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 ${
                  active
                    ? 'bg-white dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] shadow-xs'
                    : 'text-[#586860] dark:text-[#94A39A] hover:text-[#1C2420] dark:hover:text-[#EDEDE8]'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Theme Toggle + Notifications + Profile */}
        <div className="flex items-center gap-2">
          {/* Theme switcher */}
          <button
            onClick={toggleTheme}
            className="p-2.5 rounded-xl text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Notifications */}
          <NotificationPanel key={user?.id || 'guest'} />

          {/* Profile Dropdown */}
          <div className="relative" ref={dropRef}>
            <button
              onClick={() => setDropOpen((o) => !o)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] transition-colors"
              aria-expanded={dropOpen}
              aria-label="User account menu"
            >
              <div className="w-8 h-8 rounded-lg bg-[#2E5A44] text-white flex items-center justify-center text-xs font-semibold shadow-xs">
                {initials}
              </div>
              <ChevronDown
                size={14}
                className={`text-[#8E9E96] transition-transform duration-200 hidden sm:block ${
                  dropOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-[#18201D] border border-[rgba(30,41,35,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-lg p-1.5 space-y-1 animate-in fade-in slide-in-from-top-1 z-50">
                <div className="px-3 py-2 border-b border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
                  <p className="text-xs font-semibold text-[#1C2420] dark:text-[#EDEDE8] truncate">
                    {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Mindful User'}
                  </p>
                  <p className="text-[11px] text-[#8E9E96] truncate">{user?.email}</p>
                </div>

                <Link
                  to="/my-profile"
                  onClick={() => setDropOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#222B27] hover:text-[#1C2420] dark:hover:text-[#EDEDE8] transition-colors"
                >
                  <User size={15} />
                  <span>My Profile</span>
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setDropOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#222B27] hover:text-[#1C2420] dark:hover:text-[#EDEDE8] transition-colors"
                >
                  <Settings size={15} />
                  <span>Settings</span>
                </Link>

                <div className="pt-1 border-t border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-[#B35638] dark:text-[#E27D60] hover:bg-[#FDF2EE] dark:hover:bg-[#B35638]/20 transition-colors"
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopNav;
