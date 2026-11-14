import { useState } from 'react';
import { User, Mail, Shield, Save, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';

const inputCls = 'w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-[#EDEDE8] focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] transition-colors';

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', email: user?.email ?? '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First and last name are required.');
      showToast('First and last name are required.', 'warning');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await updateProfile({ firstName: form.firstName, lastName: form.lastName });
      setSaved(true);
      showToast('Profile updated successfully.', 'success');
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-3">
          <User size={26} className="text-[#2E5A44] dark:text-[#528D6D]" /> Profile &amp; Account
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">Manage personal identity and security settings</p>
      </div>

      {/* Avatar card */}
      <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] flex items-center gap-5 shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center text-2xl font-bold flex-shrink-0 border border-[#2E5A44]/20">
          {user?.firstName?.[0] ?? 'U'}{user?.lastName?.[0] ?? ''}
        </div>
        <div>
          <h2 className="text-lg font-serif font-bold text-slate-800 dark:text-[#EDEDE8]">{user?.firstName} {user?.lastName}</h2>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-0.5">{user?.email}</p>
          <span className="inline-block mt-2 px-2.5 py-0.5 bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] text-[10px] font-semibold rounded-md uppercase tracking-wider">
            {user?.role ?? 'STUDENT'}
          </span>
        </div>
      </div>

      {/* Edit */}
      <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
        <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-4 flex items-center gap-2">
          <User size={15} className="text-[#2E5A44] dark:text-[#528D6D]" /> Personal Information
        </h2>
        {saved && (
          <div className="mb-4 p-3 rounded-xl bg-[#528D6D]/10 border border-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] text-xs font-medium flex items-center gap-2">
            <CheckCircle size={15} /> Profile details saved.
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#B35638]/10 border border-[#B35638]/20 text-[#B35638] text-xs flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(['firstName', 'lastName'] as const).map(field => (
              <div key={field} className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8]">
                  {field === 'firstName' ? 'First Name' : 'Last Name'}
                </label>
                <input
                  name={field}
                  type="text"
                  value={form[field]}
                  onChange={e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] flex items-center gap-1.5">
              <Mail size={13} /> Email Address
            </label>
            <input name="email" type="email" value={form.email} disabled className={`${inputCls} opacity-60 cursor-not-allowed`} />
            <p className="text-[11px] text-slate-400 dark:text-[#7A8A82]">Email address is managed by your university authentication.</p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] text-white rounded-xl font-semibold text-xs transition-colors disabled:opacity-50 shadow-xs min-h-[42px]"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>{saving ? 'Saving…' : 'Save Changes'}</span>
          </button>
        </form>
      </div>

      {/* Security */}
      <div className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
        <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-3 flex items-center gap-2">
          <Shield size={15} className="text-[#2E5A44] dark:text-[#528D6D]" /> Security &amp; Access
        </h2>
        <div className="space-y-2.5">
          <div className="flex items-center justify-between p-3.5 bg-[#F8F7F4] dark:bg-[#141C19] rounded-xl border border-[rgba(0,0,0,0.04)] dark:border-[rgba(255,255,255,0.04)]">
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8]">Account Password</p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A39A]">Encrypted password authentication</p>
            </div>
            <button
              onClick={() => navigate('/forgot-password')}
              className="text-xs font-semibold text-[#2E5A44] dark:text-[#528D6D] hover:underline transition-colors"
            >
              Update Password
            </button>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#F8F7F4] dark:bg-[#141C19] rounded-xl border border-[rgba(0,0,0,0.04)] dark:border-[rgba(255,255,255,0.04)]">
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-[#EDEDE8]">Institutional Status</p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A39A]">{user?.email}</p>
            </div>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-[#2E5A44] dark:text-[#528D6D]">
              <CheckCircle size={13} /> Active Student
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
