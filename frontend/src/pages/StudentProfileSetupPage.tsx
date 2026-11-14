import { useState, useEffect } from 'react';
import {
  User, GraduationCap, BookOpen, Heart, Save,
  CheckCircle, AlertCircle, Loader2, Camera,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiClient } from '../services/api';

const inputCls = 'w-full bg-[#F8F7F4] dark:bg-[#141C19] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 dark:placeholder:text-[#586860] focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] transition-colors';

const GENDER_OPTIONS = ['Prefer not to say', 'Male', 'Female', 'Non-binary', 'Other'];
const YEAR_OPTIONS   = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Postgraduate', 'PhD'];

const WELLNESS_GOAL_TAGS = [
  'Reduce anxiety', 'Manage stress', 'Improve sleep',
  'Build confidence', 'Overcome loneliness', 'Academic performance',
  'Grief support', 'Better relationships', 'Work-life balance',
  'Self-discovery', 'Addiction support', 'Trauma healing',
];

interface StudentProfileForm {
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  institution: string;
  course: string;
  yearOfStudy: string;
  studentIdNo: string;
  bio: string;
  wellnessGoals: string[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  preferredCounsellorGender: string;
  consentForDataSharing: boolean;
}

const countWords = (text: string) =>
  text.trim() === '' ? 0 : text.trim().split(/\s+/).length;

const StudentProfileSetupPage = () => {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState<StudentProfileForm>({
    firstName: user?.firstName ?? '',
    lastName:  user?.lastName  ?? '',
    gender: 'Prefer not to say',
    dateOfBirth: '',
    institution: '',
    course: '',
    yearOfStudy: '1st Year',
    studentIdNo: '',
    bio: '',
    wellnessGoals: [],
    emergencyContactName: '',
    emergencyContactPhone: '',
    preferredCounsellorGender: 'No preference',
    consentForDataSharing: false,
  });

  const [saving, setSaving]   = useState(false);
  const [saved,  setSaved]    = useState(false);
  const [error,  setError]    = useState('');
  const [loading, setLoading] = useState(true);

  const wordCount = countWords(form.bio);
  const bioOver   = wordCount > 100;

  useEffect(() => {
    if (!user?.id) return;
    apiClient.get<Partial<StudentProfileForm>>(`/users/${user.id}`)
      .then(data => {
        setForm(prev => ({
          ...prev,
          firstName: (data as { firstName?: string }).firstName ?? prev.firstName,
          lastName:  (data as { lastName?: string }).lastName  ?? prev.lastName,
        }));
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    apiClient.get<Partial<StudentProfileForm>>(`/users/students/${user.id}/profile`)
      .then(data => {
        setForm(prev => ({
          ...prev,
          ...(data.gender              ? { gender:              data.gender }              : {}),
          ...(data.dateOfBirth         ? { dateOfBirth:         data.dateOfBirth }         : {}),
          ...(data.emergencyContactName  ? { emergencyContactName:  data.emergencyContactName }  : {}),
          ...(data.emergencyContactPhone ? { emergencyContactPhone: data.emergencyContactPhone } : {}),
        }));
      })
      .catch(() => {});
  }, [user?.id]);

  const set = (field: keyof StudentProfileForm, value: unknown) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const toggleGoal = (goal: string) =>
    set('wellnessGoals', form.wellnessGoals.includes(goal)
      ? form.wellnessGoals.filter(g => g !== goal)
      : [...form.wellnessGoals, goal]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bioOver) {
      setError('Bio must be 100 words or fewer.');
      showToast('Please shorten your bio to 100 words or fewer.', 'warning');
      return;
    }
    if (!form.institution.trim()) {
      setError('Institution name is required.');
      showToast('Please enter your educational institution name.', 'warning');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateProfile({ firstName: form.firstName, lastName: form.lastName });
      await apiClient.put(`/users/${user?.id}`, {
        firstName: form.firstName,
        lastName:  form.lastName,
        gender:    form.gender,
        dateOfBirth: form.dateOfBirth || null,
        emergencyContactName:  form.emergencyContactName,
        emergencyContactPhone: form.emergencyContactPhone,
        preferredCounsellorGender: form.preferredCounsellorGender,
        wellnessGoals:  form.wellnessGoals,
        consentForDataSharing: form.consentForDataSharing,
        bio:            form.bio,
        institution:    form.institution,
        course:         form.course,
        yearOfStudy:    form.yearOfStudy,
        studentIdNo:    form.studentIdNo,
      });
      setSaved(true);
      showToast('Profile updated successfully.', 'success');
      setTimeout(() => setSaved(false), 3000);
    } catch {
      const err = 'Failed to save profile. Please check your connection and try again.';
      setError(err);
      showToast(err, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <Loader2 size={24} className="animate-spin text-[#2E5A44] dark:text-[#528D6D]" />
      <p className="text-xs text-slate-400 dark:text-[#7A8A82]">Loading your profile details…</p>
    </div>
  );

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-3">
          <User size={24} className="text-[#2E5A44] dark:text-[#528D6D]" /> My Profile
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">
          Help your counsellor understand your academic context and wellness intentions.
        </p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#528D6D]/10 border border-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] text-xs font-medium">
          <CheckCircle size={15} /> Profile saved successfully.
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#B35638]/10 border border-[#B35638]/20 text-[#B35638] text-xs">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">

        {/* ── Avatar + name ── */}
        <section className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-4 flex items-center gap-2">
            <User size={16} className="text-[#2E5A44] dark:text-[#528D6D]" /> Personal Information
          </h2>

          <div className="flex items-center gap-5 mb-5">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-[#2E5A44]/15 dark:bg-[#528D6D]/20 text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center text-xl font-bold border border-[#2E5A44]/20">
                {form.firstName?.[0] ?? 'S'}{form.lastName?.[0] ?? ''}
              </div>
              <button
                type="button"
                className="absolute -bottom-1 -right-1 w-6 h-6 bg-white dark:bg-[#222B27] border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] rounded-full flex items-center justify-center text-slate-600 dark:text-[#EDEDE8] hover:bg-black/5 transition-colors"
                aria-label="Change photo"
              >
                <Camera size={11} />
              </button>
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-[#EDEDE8] text-base">{form.firstName} {form.lastName}</p>
              <p className="text-xs text-slate-500 dark:text-[#94A39A]">{user?.email}</p>
              <span className="inline-block mt-1 px-2 py-0.5 bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D] text-[10px] font-semibold rounded-md uppercase tracking-wider">
                Student
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">First Name</label>
              <input value={form.firstName} onChange={e => set('firstName', e.target.value)} placeholder="First name" className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Last Name</label>
              <input value={form.lastName} onChange={e => set('lastName', e.target.value)} placeholder="Last name" className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Gender</label>
              <select value={form.gender} onChange={e => set('gender', e.target.value)} className={inputCls}>
                {GENDER_OPTIONS.map(g => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Date of Birth</label>
              <input type="date" value={form.dateOfBirth} onChange={e => set('dateOfBirth', e.target.value)}
                max={new Date().toISOString().split('T')[0]} className={inputCls} />
            </div>
          </div>
        </section>

        {/* ── Academic Background ── */}
        <section className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-4 flex items-center gap-2">
            <GraduationCap size={16} className="text-[#2E5A44] dark:text-[#528D6D]" /> Academic Background
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Institution / University *</label>
              <input value={form.institution} onChange={e => set('institution', e.target.value)}
                placeholder="e.g. University of Mumbai, IIT Delhi" className={inputCls} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Course / Major</label>
              <input value={form.course} onChange={e => set('course', e.target.value)}
                placeholder="e.g. Computer Science, Psychology" className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Year of Study</label>
              <select value={form.yearOfStudy} onChange={e => set('yearOfStudy', e.target.value)} className={inputCls}>
                {YEAR_OPTIONS.map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Student ID (optional)</label>
              <input value={form.studentIdNo} onChange={e => set('studentIdNo', e.target.value)}
                placeholder="Institutional ID number" className={inputCls} />
            </div>
          </div>
        </section>

        {/* ── Bio ── */}
        <section className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-1.5 flex items-center gap-2">
            <BookOpen size={16} className="text-[#2E5A44] dark:text-[#528D6D]" /> Personal Note
            <span className="ml-auto text-[11px] font-normal text-slate-500 dark:text-[#7A8A82]">Visible to your counsellor</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mb-3">
            In up to 100 words, briefly share your background, academic challenges, or what you hope to address.
          </p>
          <textarea
            value={form.bio}
            onChange={e => set('bio', e.target.value)}
            rows={4}
            placeholder="e.g. I am balancing exams with relocation stress and feel drained. Hoping to build calmer routines…"
            className={`${inputCls} resize-none ${bioOver ? 'border-[#B35638]' : ''}`}
          />
          <div className="flex items-center justify-between mt-1.5">
            <p className={`text-[11px] font-medium ${bioOver ? 'text-[#B35638]' : wordCount >= 80 ? 'text-[#C28E3A]' : 'text-slate-400 dark:text-[#7A8A82]'}`}>
              {wordCount}/100 words{bioOver ? ' — please shorten your bio' : ''}
            </p>
          </div>
        </section>

        {/* ── Wellness Goals ── */}
        <section className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-1.5 flex items-center gap-2">
            <Heart size={16} className="text-[#2E5A44] dark:text-[#528D6D]" /> Wellness Focus Areas
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mb-3">
            Select the areas you wish to strengthen.
          </p>
          <div className="flex flex-wrap gap-2">
            {WELLNESS_GOAL_TAGS.map(goal => {
              const active = form.wellnessGoals.includes(goal);
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => toggleGoal(goal)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors border min-h-[36px] ${
                    active
                      ? 'bg-[#2E5A44] text-white border-[#2E5A44] dark:bg-[#528D6D] dark:border-[#528D6D]'
                      : 'bg-[#F8F7F4] dark:bg-[#141C19] text-slate-600 dark:text-[#EDEDE8] border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] hover:border-[#2E5A44]'
                  }`}
                >
                  {goal}
                </button>
              );
            })}
          </div>
        </section>

        {/* ── Emergency Contact ── */}
        <section className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-1.5">Emergency Contact</h2>
          <p className="text-xs text-slate-500 dark:text-[#94A39A] mb-3">Only used if you are in immediate personal crisis.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Contact Name</label>
              <input value={form.emergencyContactName} onChange={e => set('emergencyContactName', e.target.value)}
                placeholder="Parent, guardian, or trusted friend" className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Contact Phone</label>
              <input type="tel" value={form.emergencyContactPhone} onChange={e => set('emergencyContactPhone', e.target.value)}
                placeholder="+91 98765 43210" className={inputCls} />
            </div>
          </div>
        </section>

        {/* ── Preferences ── */}
        <section className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-xs">
          <h2 className="text-sm font-serif font-bold text-slate-800 dark:text-[#EDEDE8] mb-3">Counsellor Preferences</h2>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#EDEDE8] block mb-1.5">Preferred Counsellor Gender</label>
            <select value={form.preferredCounsellorGender} onChange={e => set('preferredCounsellorGender', e.target.value)} className={`${inputCls} max-w-xs`}>
              {['No preference', 'Male', 'Female', 'Non-binary'].map(g => <option key={g}>{g}</option>)}
            </select>
          </div>

          <div className="mt-4 flex items-start gap-3">
            <input
              type="checkbox"
              id="consent"
              checked={form.consentForDataSharing}
              onChange={e => set('consentForDataSharing', e.target.checked)}
              className="w-4 h-4 rounded accent-[#2E5A44] mt-0.5"
            />
            <label htmlFor="consent" className="text-xs text-slate-500 dark:text-[#94A39A] cursor-pointer leading-relaxed">
              I consent to anonymized wellness metrics being used for platform safety and service improvements. Personal identifiers are never disclosed.
            </label>
          </div>
        </section>

        {/* ── Save ── */}
        <button
          type="submit"
          disabled={saving || bioOver}
          className="flex items-center gap-2 px-6 py-3 bg-[#2E5A44] hover:bg-[#234534] dark:bg-[#528D6D] dark:hover:bg-[#43755A] text-white font-semibold rounded-xl text-xs transition-colors shadow-xs disabled:opacity-50 min-h-[44px]"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          <span>{saving ? 'Saving changes…' : 'Save Profile'}</span>
        </button>
      </form>
    </div>
  );
};

export default StudentProfileSetupPage;
