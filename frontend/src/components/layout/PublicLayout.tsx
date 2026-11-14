import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sun, Moon, LogOut, Heart } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import ErrorBoundary from '../common/ErrorBoundary';

const publicNav = [
  { to: '/about',           label: 'About Us' },
  { to: '/success-stories', label: 'Success Stories' },
  { to: '/crisis-support',  label: 'Crisis Support' },
];

const PublicLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const dashPath = user?.role === 'COUNSELLOR' ? '/counsellor/dashboard' : '/dashboard';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FBFBF9] dark:bg-[#111614] text-[#1C2420] dark:text-[#EDEDE8] flex flex-col transition-colors duration-300">
      {/* ── Top Navigation ── */}
      <header className="sticky top-0 z-40 glass-header">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Brand */}
          <Link to={isAuthenticated ? dashPath : '/'} className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-[#EBF2ED] dark:bg-[#222B27] flex items-center justify-center text-[#2E5A44] dark:text-[#528D6D] group-hover:scale-105 transition-transform duration-300">
              <Heart size={18} className="fill-[#2E5A44]/20 dark:fill-[#528D6D]/30" />
            </div>
            <span className="font-serif text-xl font-bold tracking-tight text-[#1C2420] dark:text-[#EDEDE8]">
              Mindful
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#F4F2EC] dark:bg-[#18201D] rounded-xl p-1 border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]">
            {publicNav.map(({ to, label }) => {
              const active = location.pathname === to;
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

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to={dashPath}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] text-xs font-semibold hover:bg-[#DFEAE2] transition-colors"
                >
                  Dashboard →
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-[#8E9E96] hover:text-[#B35638] transition-colors"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-xs font-semibold text-[#586860] dark:text-[#94A39A] hover:text-[#1C2420] dark:hover:text-[#EDEDE8] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E5A44] hover:bg-[#244836] text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  Join Sanctuary
                </Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden p-2.5 rounded-xl hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] text-[#586860] dark:text-[#94A39A] min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {menuOpen && (
          <div className="md:hidden border-t border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] bg-white dark:bg-[#18201D] px-6 py-4 space-y-3">
            {publicNav.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#586860] dark:text-[#94A39A] hover:text-[#1C2420] dark:hover:text-[#EDEDE8]"
              >
                {label}
              </Link>
            ))}
            <div className="pt-3 border-t border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  to={dashPath}
                  onClick={() => setMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl bg-[#2E5A44] text-white text-xs font-semibold"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-xl border border-[rgba(30,41,35,0.1)] dark:border-[rgba(255,255,255,0.1)] text-xs font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-xl bg-[#2E5A44] text-white text-xs font-semibold"
                  >
                    Join Sanctuary
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content with Error Boundary */}
      <main className="flex-1">
        <ErrorBoundary fallbackTitle="Page Unavailable" fallbackMessage="We couldn't render this page. Take a moment and refresh.">
          <Outlet />
        </ErrorBoundary>
      </main>

      {/* Footer */}
      <footer className="border-t border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] bg-[#F4F2EC] dark:bg-[#18201D] py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E9E96]">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">Mindful</span>
            <span>— A confidential student wellness sanctuary.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-[#1C2420] dark:hover:text-[#EDEDE8] transition-colors">About</Link>
            <Link to="/crisis-support" className="hover:text-[#B35638] transition-colors font-medium">Crisis Helpline (112)</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
