import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarCheck, MessageSquare,
  Users, FileText, Settings, LogOut, Plus, Stethoscope, Heart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface Props { open: boolean; onClose: () => void; }

const navItems = [
  { to: '/counsellor/dashboard',    icon: LayoutDashboard, label: 'Dashboard'            },
  { to: '/counsellor/appointments', icon: CalendarCheck,   label: 'Appointments'         },
  { to: '/counsellor/students',     icon: Users,           label: 'Students'             },
  { to: '/counsellor/messages',     icon: MessageSquare,   label: 'Messages'             },
  { to: '/counsellor/notes',        icon: FileText,        label: 'Clinical Notes'       },
  { to: '/counsellor/availability', icon: CalendarCheck,   label: 'Availability'         },
  { to: '/counsellor/profile',      icon: Stethoscope,     label: 'Practitioner Profile' },
  { to: '/counsellor/settings',     icon: Settings,        label: 'Account Settings'     },
];

const CounsellorSidebar = ({ open, onClose }: Props) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => { await logout(); navigate('/login'); };

  return (
    <aside className={`
      fixed md:static inset-y-0 left-0 z-30
      w-64 bg-white dark:bg-[#141C19] border-r border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]
      flex flex-col h-screen shadow-xs
      transform transition-transform duration-300 ease-out
      ${open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    `}>
      {/* Brand */}
      <div className="px-6 py-5 flex items-center gap-3 border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
        <div className="w-9 h-9 rounded-xl bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center flex-shrink-0">
          <Heart size={18} className="fill-[#2E5A44]/30" />
        </div>
        <div>
          <h1 className="text-base font-serif font-bold text-slate-800 dark:text-[#EDEDE8] leading-tight">Mindful</h1>
          <p className="text-[#94A39A] text-[11px]">Practitioner Portal</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col gap-1 px-3 py-4 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium rounded-xl transition-colors min-h-[40px] ${
                isActive
                  ? 'text-white bg-[#2E5A44] dark:bg-[#234534] shadow-xs'
                  : 'text-slate-600 dark:text-[#94A39A] hover:bg-black/5 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-[#EDEDE8]'
              }`
            }
          >
            <Icon size={16} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer / CTA */}
      <div className="p-4 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]">
        <button
          onClick={() => { navigate('/counsellor/appointments'); onClose(); }}
          className="w-full bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors text-xs mb-3 shadow-xs min-h-[40px]"
        >
          <Plus size={15} /> Schedule Session
        </button>

        <div className="flex items-center justify-between p-2 rounded-xl bg-[#F8F7F4] dark:bg-[#18201D] border border-[rgba(0,0,0,0.04)] dark:border-[rgba(255,255,255,0.04)]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center text-xs font-bold flex-shrink-0">
              {user?.firstName?.[0] ?? 'C'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8] truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-[10px] text-slate-400 dark:text-[#7A8A82] truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg hover:bg-[#B35638]/10 text-slate-400 hover:text-[#B35638] transition-colors flex-shrink-0"
            aria-label="Logout"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default CounsellorSidebar;
