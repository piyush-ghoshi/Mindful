import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, GraduationCap, HeartHandshake, Loader2, Heart } from 'lucide-react';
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

const ROLES = [
  {
    id: 'STUDENT',
    label: 'Student',
    desc: 'Self-reflection, wellness tracking, & sessions',
    icon: GraduationCap,
  },
  {
    id: 'COUNSELLOR',
    label: 'Counsellor',
    desc: 'Clinical appointments & student care',
    icon: HeartHandshake,
  },
];

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, signInWithGoogle, loading, error: authError, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '',
    password: '', confirmPassword: '', role: 'STUDENT',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = 'First name is required.';
    if (!form.lastName.trim()) e.lastName = 'Last name is required.';
    if (!form.email) e.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Please enter a valid email address.';
    if (!form.password) e.password = 'Password is required.';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters.';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors(p => ({ ...p, [e.target.name]: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setSubmitting(true);
      await register(form.email, form.password, form.firstName, form.lastName, form.role);
      navigate('/dashboard');
    } catch {
      // Handled via authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    try {
      setGoogleLoading(true);
      const res = await signInWithGoogle();
      if (!res.isNewUser) navigate('/dashboard');
    } catch {
      // Handled via authError
    } finally {
      setGoogleLoading(false);
    }
  };

  const inputCls = (field: string) =>
    `w-full bg-[#18201D] border rounded-xl px-4 py-3 text-sm text-[#EDEDE8] placeholder:text-[#586860] focus:outline-none transition-colors duration-200 ${
      errors[field]
        ? 'border-[#B35638] focus:border-[#B35638]'
        : 'border-[rgba(255,255,255,0.08)] focus:border-[#528D6D] focus:ring-1 focus:ring-[#528D6D]'
    }`;

  // Password strength
  const pwStrength = () => {
    const pw = form.password;
    if (!pw) return { pct: 0, label: '', color: '' };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { pct: 25, label: 'Weak', color: 'bg-[#B35638]' };
    if (score === 2) return { pct: 50, label: 'Fair', color: 'bg-[#C28E3A]' };
    if (score === 3) return { pct: 75, label: 'Good', color: 'bg-[#528D6D]' };
    return { pct: 100, label: 'Strong', color: 'bg-[#528D6D]' };
  };
  const strength = pwStrength();

  return (
    <>
      <div className="min-h-screen flex bg-[#111614] text-[#EDEDE8]">
        {/* Left Side: Editorial Story */}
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

          {/* Narrative */}
          <div className="space-y-6 max-w-md">
            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#528D6D]">
                Sanctuary for your wellbeing
              </span>
              <h1 className="text-4xl font-serif font-bold text-[#EDEDE8] leading-tight">
                Begin your mindful journey today.
              </h1>
              <p className="text-sm text-[#94A39A] leading-relaxed">
                Join a secure community of students and licensed mental health practitioners committed to gentle, empathetic, and confidential support.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-[rgba(255,255,255,0.08)]">
              {[
                'Private assessment with personalized wellness reports',
                'Seamless appointment booking with licensed counsellors',
                'Daily mood, energy, and sleep reflection tools',
                'Complete confidentiality and data protection',
              ].map(item => (
                <div key={item} className="flex items-center gap-3 text-xs text-[#94A39A]">
                  <div className="w-4 h-4 rounded-full bg-[#222B27] text-[#528D6D] flex items-center justify-center flex-shrink-0 text-[10px]">
                    ✓
                  </div>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-10 pt-2">
              <div>
                <p className="text-xl font-serif font-bold text-[#EDEDE8]">100%</p>
                <p className="text-[11px] text-[#7A8A82]">Confidential</p>
              </div>
              <div>
                <p className="text-xl font-serif font-bold text-[#EDEDE8]">24 / 7</p>
                <p className="text-[11px] text-[#7A8A82]">Companion Support</p>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#586860]">
            &copy; {new Date().getFullYear()} Mindful Platform. All rights reserved.
          </p>
        </div>

        {/* Right Side: Registration Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 overflow-y-auto">
          <div className="w-full max-w-md py-6">
            <div className="mb-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#528D6D]">
                Account Registration
              </span>
              <h2 className="text-3xl font-serif font-bold text-[#EDEDE8] mt-1">
                Create an account
              </h2>
              <p className="text-xs text-[#94A39A] mt-1">
                Begin your safe, confidential wellness experience
              </p>
            </div>

            {authError && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#B35638]/10 border border-[#B35638]/20 text-[#B35638] text-xs">
                {authError}
              </div>
            )}

            {/* Google Signup */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading || submitting || googleLoading}
              className="w-full flex items-center justify-center gap-3 bg-[#18201D] hover:bg-[#202B27] text-[#EDEDE8] border border-[rgba(255,255,255,0.08)] py-3 rounded-xl transition-colors duration-200 disabled:opacity-50 text-xs font-semibold min-h-[44px]"
            >
              <GoogleIcon />
              <span>{googleLoading ? 'Connecting…' : 'Continue with Google'}</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-4 my-5">
              <div className="flex-1 h-px bg-[rgba(255,255,255,0.08)]" />
              <span className="text-[11px] text-[#586860] uppercase tracking-wider">or register with email</span>
              <div className="flex-1 h-px bg-[rgba(255,255,255,0.08)]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role selection */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A39A] mb-2">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {ROLES.map(({ id, label, desc, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, role: id }))}
                      className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-colors duration-200 min-h-[92px] ${
                        form.role === id
                          ? 'border-[#528D6D] bg-[#528D6D]/10 text-[#EDEDE8]'
                          : 'border-[rgba(255,255,255,0.08)] bg-[#18201D] text-[#94A39A] hover:border-[rgba(255,255,255,0.15)]'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <Icon size={16} className={form.role === id ? 'text-[#528D6D]' : 'text-[#7A8A82]'} />
                        {form.role === id && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#528D6D]" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#EDEDE8]">{label}</p>
                      <p className="text-[10px] text-[#7A8A82] leading-tight mt-0.5">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Names */}
              <div className="grid grid-cols-2 gap-3">
                {(['firstName', 'lastName'] as const).map(field => (
                  <div key={field}>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A39A] mb-1.5">
                      {field === 'firstName' ? 'First Name' : 'Last Name'}
                    </label>
                    <input
                      name={field}
                      type="text"
                      value={form[field]}
                      onChange={handleChange}
                      placeholder={field === 'firstName' ? 'Aria' : 'Chen'}
                      disabled={loading || submitting}
                      className={inputCls(field)}
                    />
                    {errors[field] && (
                      <p className="text-[#B35638] text-[11px] mt-1">{errors[field]}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Email */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A39A] mb-1.5" htmlFor="reg-email">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="student@university.edu"
                  disabled={loading || submitting}
                  className={inputCls('email')}
                />
                {errors.email && (
                  <p className="text-[#B35638] text-[11px] mt-1">{errors.email}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A39A] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="At least 8 characters"
                    disabled={loading || submitting}
                    className={`${inputCls('password')} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#586860] hover:text-[#EDEDE8] transition-colors p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {form.password && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1 rounded-full bg-[rgba(255,255,255,0.08)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${strength.color} transition-all duration-300`}
                        style={{ width: `${strength.pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-[#7A8A82]">{strength.label}</span>
                  </div>
                )}
                {errors.password && (
                  <p className="text-[#B35638] text-[11px] mt-1">{errors.password}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A39A] mb-1.5">
                  Confirm Password
                </label>
                <input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  disabled={loading || submitting}
                  className={inputCls('confirmPassword')}
                />
                {errors.confirmPassword && (
                  <p className="text-[#B35638] text-[11px] mt-1">{errors.confirmPassword}</p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || submitting}
                className="w-full flex items-center justify-center gap-2 bg-[#2E5A44] hover:bg-[#234534] text-white font-semibold py-3 rounded-xl transition-colors duration-200 disabled:opacity-50 text-xs tracking-wide shadow-xs mt-2 min-h-[44px]"
              >
                {loading || submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Creating account…</span>
                  </>
                ) : (
                  <>
                    <span>Create account</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-[#7A8A82]">
              Already have an account?{' '}
              <Link to="/login" className="text-[#528D6D] hover:underline font-semibold ml-1">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      <GoogleProfileModal onComplete={() => navigate('/dashboard')} />
    </>
  );
};

export default RegisterPage;
