import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Heart, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ForgotPasswordPage = () => {
  const { sendPasswordResetEmail, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { setError('Please provide your email address.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Please enter a valid email address.'); return; }
    try {
      await sendPasswordResetEmail(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset email. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111614] text-[#EDEDE8] p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-[#18201D] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#528D6D] mx-auto mb-4">
            <Heart size={22} className="fill-[#528D6D]/30" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#EDEDE8]">Reset Password</h1>
          <p className="text-xs text-[#94A39A] mt-1.5">
            We will send a secure recovery link to your registered email address.
          </p>
        </div>

        <div className="bg-[#18201D] rounded-2xl p-8 border border-[rgba(255,255,255,0.08)] shadow-sm">
          {sent ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-[#528D6D]/15 text-[#528D6D] flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={28} />
              </div>
              <h2 className="text-lg font-serif font-bold text-[#EDEDE8] mb-2">Check your inbox</h2>
              <p className="text-xs text-[#94A39A] mb-6 leading-relaxed">
                We sent a password reset link to <strong className="text-[#EDEDE8]">{email}</strong>. Please check your spam folder if it doesn't appear shortly.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#528D6D] hover:underline transition-all"
              >
                <ArrowLeft size={14} /> Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A39A]" htmlFor="email">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  placeholder="student@university.edu"
                  disabled={loading}
                  className={`w-full bg-[#141C19] border rounded-xl px-4 py-3 text-sm text-[#EDEDE8] placeholder:text-[#586860] focus:outline-none transition-colors duration-200 ${
                    error
                      ? 'border-[#B35638] focus:border-[#B35638]'
                      : 'border-[rgba(255,255,255,0.08)] focus:border-[#528D6D] focus:ring-1 focus:ring-[#528D6D]'
                  }`}
                />
                {error && <p className="text-[11px] text-[#B35638] mt-0.5">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-[#2E5A44] hover:bg-[#234534] text-white font-semibold py-3 rounded-xl transition-colors duration-200 disabled:opacity-50 text-xs tracking-wide shadow-xs min-h-[44px]"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Sending link…</span>
                  </>
                ) : (
                  <span>Send Reset Link</span>
                )}
              </button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-[#7A8A82] hover:text-[#EDEDE8] transition-colors"
                >
                  <ArrowLeft size={13} />
                  <span>Return to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
