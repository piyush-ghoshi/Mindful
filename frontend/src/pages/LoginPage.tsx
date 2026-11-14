import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Shield, Heart, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import GoogleProfileModal from '../components/GoogleProfileModal';

const GoogleIcon = () => (
  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signInWithGoogle, loading, error: authError, isAuthenticated } = useAuth();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (isAuthenticated) navigate(from, { replace: true });
  }, [isAuthenticated, navigate, from]);

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.email) e.email = 'Please provide your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Please enter a valid email address.';
    if (!form.password) e.password = 'Please provide your password.';
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((p) => ({ ...p, [e.target.name]: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setSubmitting(true);
      await login(form.email, form.password);
      navigate(from, { replace: true });
    } catch {
      // Handled via authError in context
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    try {
      setGoogleLoading(true);
      await signInWithGoogle();
    } catch {
      // Handled via authError in context
    } finally {
      setGoogleLoading(false);
    }
  };

  const inputCls = (field: string) =>
    `w-full bg-[#18201D] border rounded-xl px-4 py-3.5 text-sm text-[#EDEDE8] placeholder:text-[#586860] focus:outline-none transition-colors duration-200 ${
      errors[field]
        ? 'border-[#B35638] focus:border-[#B35638]'
        : 'border-[rgba(255,255,255,0.08)] focus:border-[#528D6D] focus:ring-1 focus:ring-[#528D6D]'
    }`;

  return (
    <>
      <div className="min-h-screen flex bg-[#111614] text-[#EDEDE8]">
        {/* Left Side: Editorial Mindfulness Story */}
        <div className="hidden lg:flex w-1/2 flex-col justify-between p-16 border-r border-[rgba(255,255,255,0.06)] relative overflow-hidden bg-[#141C19]">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#222B27] flex items-center justify-center text-[#528D6D]">
              <Heart size={20} className="fill-[#528D6D]/30" />
            </div>
            <span className="font-serif text-2xl font-bold tracking-tight text-[#EDEDE8]">
              Mindful
            </span>
          </div>

          {/* Calming Narrative */}
          <div className="space-y-6 max-w-md">
            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#528D6D]">
                Confidential Student Wellness
              </span>
              <h1 className="text-4xl font-serif font-bold text-[#EDEDE8] leading-tight">
                Your mind deserves gentle, unwavering care.
              </h1>
              <p className="text-sm text-[#94A39A] leading-relaxed">
                Step into a serene sanctuary designed for private support, emotional tracking, and licensed counselling guidance throughout your academic journey.
              </p>
            </div>

            {/* Peaceful Principles */}
            <div className="space-y-3 pt-4 border-t border-[rgba(255,255,255,0.08)]">
              {[
                { title: 'Strict Confidentiality', desc: 'Your chats, mood logs, and clinical records are private.' },
                { title: 'Empathetic Companion', desc: 'MindBot AI offers 24/7 grounded non-clinical support.' },
                { title: 'Licensed Counsellors', desc: 'Seamlessly schedule video, phone, or in-person sessions.' },
              ].map(({ title, desc }) => (
                <div key={title} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#222B27] text-[#528D6D] flex items-center justify-center mt-0.5 flex-shrink-0 text-xs">
                    ✓
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold text-[#EDEDE8]">{title}</h2>
                    <p className="text-[11px] text-[#8E9E96]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer note */}
          <div className="flex items-center gap-2 text-xs text-[#586860]">
            <Shield size={14} />
            <span>End-to-end encrypted identity and HIPAA-compliant architecture.</span>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative">
          <div className="w-full max-w-md space-y-6">
            {/* Mobile Header */}
            <div className="flex items-center gap-2.5 mb-2 lg:hidden">
              <div className="w-8 h-8 rounded-lg bg-[#222B27] flex items-center justify-center text-[#528D6D]">
                <Heart size={16} className="fill-[#528D6D]/30" />
              </div>
              <span className="font-serif text-xl font-bold tracking-tight text-[#EDEDE8]">
                Mindful
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-3xl font-serif font-bold text-[#EDEDE8]">
                Sign In
              </h2>
              <p className="text-xs sm:text-sm text-[#94A39A]">
                Enter your credentials to return to your sanctuary.
              </p>
            </div>

            {/* Context Auth Error */}
            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#B35638]/15 border border-[#B35638]/30 text-[#E27D60] text-xs font-medium leading-relaxed"
              >
                {authError}
              </div>
            )}

            {/* Google One-Click Button */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading || submitting || googleLoading}
              className="w-full flex items-center justify-center gap-3 bg-[#18201D] hover:bg-[#222B27] border border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.15)] text-[#EDEDE8] font-medium py-3.5 rounded-xl transition-all duration-200 disabled:opacity-50 text-xs sm:text-sm min-h-[48px]"
            >
              {googleLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin text-[#528D6D]" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* Subtle Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[rgba(255,255,255,0.08)]" />
              <span className="text-[11px] text-[#586860] uppercase tracking-wider">
                or email
              </span>
              <div className="flex-1 h-px bg-[rgba(255,255,255,0.08)]" />
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#94A39A]"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@university.edu"
                  disabled={loading || submitting}
                  className={inputCls('email')}
                />
                {errors.email && (
                  <p className="text-xs text-[#B35638] dark:text-[#E27D60] font-medium">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#94A39A]"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#528D6D] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    disabled={loading || submitting}
                    className={`${inputCls('password')} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#586860] hover:text-[#94A39A] transition-colors p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-[#B35638] dark:text-[#E27D60] font-medium">
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#2E5A44] hover:bg-[#244836] text-white font-semibold py-3.5 rounded-xl transition-all duration-200 disabled:opacity-50 text-xs sm:text-sm min-h-[48px] shadow-xs"
              >
                {loading || submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Signing in gently...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Sanctuary</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-xs text-[#8E9E96]">
              New to Mindful?{' '}
              <Link to="/register" className="text-[#528D6D] font-semibold hover:underline">
                Create a free account →
              </Link>
            </p>
          </div>
        </div>
      </div>

      <GoogleProfileModal onComplete={() => navigate(from, { replace: true })} />
    </>
  );
};

export default LoginPage;
