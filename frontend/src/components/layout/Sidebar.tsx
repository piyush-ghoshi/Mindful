import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Bot, BookOpen, CalendarCheck, Library,
  MessageSquare, TrendingUp, Settings, LogOut, AlertTriangle,
  Users, User, Heart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const navItems = [
  { to: '/dashboard',        icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/mood-journal',     icon: BookOpen,        label: 'Mood Journal' },
  { to: '/appointments',     icon: CalendarCheck,   label: 'Appointments' },
  { to: '/messages',         icon: MessageSquare,   label: 'Messages' },
  { to: '/forum',            icon: Users,           label: 'Community Forum' },
  { to: '/resources',        icon: Library,         label: 'Resource Hub' },
  { to: '/wellness-tracker', icon: TrendingUp,      label: 'Wellness Tracker' },
  { to: '/mindbot',          icon: Bot,             label: 'MindBot AI' },
  { to: '/my-profile',       icon: User,            label: 'My Profile' },
];

const Sidebar = ({ open, onClose }: SidebarProps) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside
      aria-label="Student Navigation"
      className={`
        fixed md:static inset-y-0 left-0 z-40 w-64 h-screen flex flex-col
        bg-[#FFFFFF] dark:bg-[#18201D]
        border-r border-[rgba(30,41,35,0.07)] dark:border-[rgba(255,255,255,0.07)]
        transition-transform duration-300 ease-out
        ${open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}
    >
      <div className="flex flex-col h-full p-4 gap-1">
        {/* Brand */}
        <div className="flex items-center gap-3 px-3 py-3 mb-2">
          <div className="w-9 h-9 rounded-xl bg-[#EBF2ED] dark:bg-[#222B27] flex items-center justify-center text-[#2E5A44] dark:text-[#528D6D] flex-shrink-0">
            <Heart size={20} className="fill-[#2E5A44]/20 dark:fill-[#528D6D]/30" />
          </div>
          <div>
            <span className="font-serif text-lg font-bold tracking-tight text-[#1C2420] dark:text-[#EDEDE8]">
              Mindful
            </span>
            <p className="text-[11px] text-[#8E9E96] dark:text-[#586860] uppercase tracking-wider font-medium">
              Student Sanctuary
            </p>
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 flex flex-col gap-1 overflow-y-auto pr-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 min-h-[44px] ${
                  isActive
                    ? 'bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] font-semibold border border-[rgba(46,90,68,0.15)] dark:border-[rgba(82,141,109,0.2)]'
                    : 'text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#1F2925] hover:text-[#1C2420] dark:hover:text-[#EDEDE8]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={18}
                    className={`flex-shrink-0 transition-colors ${
                      isActive ? 'text-[#2E5A44] dark:text-[#528D6D]' : 'text-[#8E9E96] dark:text-[#586860]'
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer Navigation Section */}
        <div className="flex flex-col gap-1 pt-3 border-t border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
          {/* Crisis Support */}
          <NavLink
            to="/crisis-support"
            onClick={onClose}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-[#FDF2EE] dark:bg-[#B35638]/10 text-[#B35638] dark:text-[#E27D60] hover:bg-[#FCE6DF] dark:hover:bg-[#B35638]/20 transition-colors min-h-[44px]"
          >
            <AlertTriangle size={18} className="flex-shrink-0" />
            <span className="font-semibold">Crisis Support</span>
          </NavLink>

          {/* Settings */}
          <NavLink
            to="/profile"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                isActive
                  ? 'bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D]'
                  : 'text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#1F2925]'
              }`
            }
          >
            <Settings size={18} className="flex-shrink-0 text-[#8E9E96]" />
            <span>Settings</span>
          </NavLink>

          {/* User Profile Mini Bar */}
          <div className="flex items-center justify-between px-3 py-2.5 mt-1 rounded-xl bg-[#F4F2EC] dark:bg-[#111614] border border-[rgba(30,41,35,0.05)] dark:border-[rgba(255,255,255,0.05)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#2E5A44] text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
                {user?.firstName?.[0] || 'U'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1C2420] dark:text-[#EDEDE8] truncate">
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Mindful User'}
                </p>
                <p className="text-[10px] text-[#8E9E96] truncate">{user?.email || ''}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-[#8E9E96] hover:text-[#B35638] hover:bg-white dark:hover:bg-[#18201D] transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
