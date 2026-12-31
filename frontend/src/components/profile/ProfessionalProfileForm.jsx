import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../services/api';
import { Button } from '@/components/ui/button';

const WORK_MODES = ['Remote', 'Hybrid', 'Onsite'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const EXPERIENCE_TYPES = [
  { value: '', label: 'Select experience type' },
  { value: 'FRESHER', label: 'Fresher' },
  { value: 'INTERN', label: 'Intern' },
  { value: 'EXPERIENCED', label: 'Experienced' },
];

const EMPTY_PROFILE = {
  full_name: '',
  phone: '',
  current_city: '',
  current_state: '',
  degree: '',
  department: '',
  college: '',
  graduation_year: '',
  cgpa: '',
  technical_skills: '',
  soft_skills: '',
  experience_type: '',
  experience_years: '',
  experience_details: [],
  projects: [],
  preferred_role: '',
  preferred_industry: '',
  preferred_location: '',
  work_mode: [],
  employment_type: [],
  expected_salary: '',
  languages: '',
  linkedin_url: '',
  github_url: '',
  portfolio_url: '',
  profile_status: 'DRAFT',
};

const inputCls =
  'mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20';
const labelCls = 'block text-xs font-medium text-foreground';
const sectionCls = 'rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4';

function splitList(str) {
  return String(str || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function toFormState(profile) {
  if (!profile) return { ...EMPTY_PROFILE };
  return {
    full_name: profile.full_name || '',
    phone: profile.phone || '',
    current_city: profile.current_city || '',
    current_state: profile.current_state || '',
    degree: profile.degree || '',
    department: profile.department || '',
    college: profile.college || '',
    graduation_year: profile.graduation_year ?? '',
    cgpa: profile.cgpa ?? '',
    technical_skills: (profile.technical_skills || []).join(', '),
    soft_skills: (profile.soft_skills || []).join(', '),
    experience_type: profile.experience_type || '',
    experience_years: profile.experience_years ?? '',
    experience_details: (profile.experience_details || []).map((item) => ({
      company: item?.company || '',
      role: item?.role || '',
      start_date: item?.start_date || '',
      end_date: item?.end_date || '',
      description: item?.description || '',
    })),
    projects: (profile.projects || []).map((item) => ({
      title: item?.title || '',
      description: item?.description || '',
      tech_stack: Array.isArray(item?.tech_stack)
        ? item.tech_stack.join(', ')
        : item?.tech_stack || '',
      url: item?.url || '',
    })),
    preferred_role: profile.preferred_role || '',
    preferred_industry: profile.preferred_industry || '',
    preferred_location: (profile.preferred_location || []).join(', '),
    work_mode: profile.work_mode || [],
    employment_type: profile.employment_type || [],
    expected_salary: profile.expected_salary ?? '',
    languages: (profile.languages || []).join(', '),
    linkedin_url: profile.linkedin_url || '',
    github_url: profile.github_url || '',
    portfolio_url: profile.portfolio_url || '',
    profile_status: profile.profile_status || 'DRAFT',
  };
}

function toPayload(form) {
  return {
    full_name: form.full_name.trim() || null,
    phone: form.phone.trim() || null,
    current_city: form.current_city.trim() || null,
    current_state: form.current_state.trim() || null,
    degree: form.degree.trim() || null,
    department: form.department.trim() || null,
    college: form.college.trim() || null,
    graduation_year: form.graduation_year === '' ? null : Number(form.graduation_year),
    cgpa: form.cgpa === '' ? null : Number(form.cgpa),
    technical_skills: splitList(form.technical_skills),
    soft_skills: splitList(form.soft_skills),
    experience_type: form.experience_type || null,
    experience_years: form.experience_years === '' ? null : Number(form.experience_years),
    experience_details: form.experience_details.map((item) => ({
      company: item.company.trim() || null,
      role: item.role.trim() || null,
      start_date: item.start_date.trim() || null,
      end_date: item.end_date.trim() || null,
      description: item.description.trim() || null,
    })),
    projects: form.projects.map((item) => ({
      title: item.title.trim() || null,
      description: item.description.trim() || null,
      tech_stack: splitList(item.tech_stack),
      url: item.url.trim() || null,
    })),
    preferred_role: form.preferred_role.trim() || null,
    preferred_industry: form.preferred_industry.trim() || null,
    preferred_location: splitList(form.preferred_location),
    work_mode: form.work_mode,
    employment_type: form.employment_type,
    expected_salary: form.expected_salary === '' ? null : Number(form.expected_salary),
    languages: splitList(form.languages),
    linkedin_url: form.linkedin_url.trim() || null,
    github_url: form.github_url.trim() || null,
    portfolio_url: form.portfolio_url.trim() || null,
  };
}

export default function ProfessionalProfileForm() {
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [completion, setCompletion] = useState({
    completion_percentage: 0,
    missing_fields: [],
    is_complete: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [profileRes, compRes] = await Promise.all([
        api.get('/user/professional-profile'),
        api.get('/user/professional-profile/completion'),
      ]);
      setForm(toFormState(profileRes.data?.profile));
      setCompletion(
        compRes.data || profileRes.data?.completion || {
          completion_percentage: 0,
          missing_fields: [],
          is_complete: false,
        }
      );
    } catch (err) {
      setLoadError(
        err.response?.data?.error || 'Failed to load professional profile.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const toggleMulti = (field, option) => {
    setForm((prev) => {
      const current = prev[field] || [];
      const exists = current.some((v) => v.toLowerCase() === option.toLowerCase());
      return {
        ...prev,
        [field]: exists
          ? current.filter((v) => v.toLowerCase() !== option.toLowerCase())
          : [...current, option],
      };
    });
  };

  const handleSaveDraft = async () => {
    if (saving || submitting) return;
    setSaving(true);
    setFieldErrors({});
    try {
      const res = await api.put('/user/professional-profile', toPayload(form));
      setForm(toFormState(res.data?.profile));
      if (res.data?.completion) setCompletion(res.data.completion);
      toast.success(
        res.data?.match_refresh_queued
          ? 'Draft saved. Personalized recommendations are updating!'
          : 'Professional profile draft saved.'
      );
    } catch (err) {
      const details = err.response?.data?.details;
      if (details) setFieldErrors(details);
      toast.error(err.response?.data?.error || 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitProfile = async () => {
    if (saving || submitting) return;
    setSubmitting(true);
    setFieldErrors({});
    try {
      const saveRes = await api.put('/user/professional-profile', toPayload(form));
      setForm(toFormState(saveRes.data?.profile));
      if (saveRes.data?.completion) setCompletion(saveRes.data.completion);

      const submitRes = await api.post('/user/professional-profile/submit');
      setForm(toFormState(submitRes.data?.profile));
      if (submitRes.data?.completion) setCompletion(submitRes.data.completion);
      toast.success('Professional profile submitted! Personalized recommendations queued.');
    } catch (err) {
      const details = err.response?.data?.details;
      if (details) setFieldErrors(details);
      const missing = err.response?.data?.missing_fields;
      if (Array.isArray(missing) && missing.length > 0) {
        setCompletion((prev) => ({
          ...prev,
          missing_fields: missing,
          completion_percentage: err.response?.data?.completion_percentage ?? prev.completion_percentage,
          is_complete: false,
        }));
        toast.error(`Please complete required fields: ${missing.join(', ').replaceAll('_', ' ')}`);
      } else {
        toast.error(err.response?.data?.error || 'Failed to submit profile.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-2xl border border-border bg-muted/40" />
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-6 w-6 text-destructive" />
        <p className="mt-2 text-sm font-medium text-destructive">{loadError}</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={loadProfile}>
          Retry
        </Button>
      </div>
    );
  }

  const pct = completion.completion_percentage || 0;

  return (
    <div className="space-y-5">
      {/* Completion Banner */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">Profile Completion: {pct}%</h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  form.profile_status === 'COMPLETED'
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                {form.profile_status === 'COMPLETED' && <CheckCircle2 className="h-3 w-3" />}
                {form.profile_status}
              </span>
            </div>
            {completion.missing_fields?.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Missing required: {completion.missing_fields.map((f) => f.replaceAll('_', ' ')).join(', ')}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving || submitting}
              onClick={handleSaveDraft}
            >
              <Save className="mr-1.5 h-4 w-4" />
              {saving ? 'Saving...' : 'Save Draft'}
            </Button>
            <Button
              type="button"
              disabled={saving || submitting}
              onClick={handleSubmitProfile}
            >
              <Send className="mr-1.5 h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Profile'}
            </Button>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* 1. Basic Information */}
      <section className={sectionCls}>
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">1. Basic Information</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pp_full_name" className={labelCls}>Full Name *</label>
            <input id="pp_full_name" className={inputCls} value={form.full_name} onChange={(e) => setField('full_name', e.target.value)} />
            {fieldErrors.full_name && <p className="mt-1 text-xs text-destructive">{fieldErrors.full_name}</p>}
          </div>
          <div>
            <label htmlFor="pp_phone" className={labelCls}>Phone</label>
            <input id="pp_phone" className={inputCls} value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="+91 9876543210" />
            {fieldErrors.phone && <p className="mt-1 text-xs text-destructive">{fieldErrors.phone}</p>}
          </div>
          <div>
            <label htmlFor="pp_current_city" className={labelCls}>Current City *</label>
            <input id="pp_current_city" className={inputCls} value={form.current_city} onChange={(e) => setField('current_city', e.target.value)} />
            {fieldErrors.current_city && <p className="mt-1 text-xs text-destructive">{fieldErrors.current_city}</p>}
          </div>
          <div>
            <label htmlFor="pp_current_state" className={labelCls}>Current State</label>
            <input id="pp_current_state" className={inputCls} value={form.current_state} onChange={(e) => setField('current_state', e.target.value)} />
          </div>
        </div>
      </section>

      {/* 2. Education */}
      <section className={sectionCls}>
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">2. Education</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pp_degree" className={labelCls}>Degree *</label>
            <input id="pp_degree" className={inputCls} value={form.degree} onChange={(e) => setField('degree', e.target.value)} placeholder="B.Tech / B.Sc / MCA" />
          </div>
          <div>
            <label htmlFor="pp_department" className={labelCls}>Department</label>
            <input id="pp_department" className={inputCls} value={form.department} onChange={(e) => setField('department', e.target.value)} placeholder="Computer Science" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pp_college" className={labelCls}>College / University *</label>
            <input id="pp_college" className={inputCls} value={form.college} onChange={(e) => setField('college', e.target.value)} />
          </div>
          <div>
            <label htmlFor="pp_grad_year" className={labelCls}>Graduation Year *</label>
            <input id="pp_grad_year" type="number" min="1950" max="2040" className={inputCls} value={form.graduation_year} onChange={(e) => setField('graduation_year', e.target.value)} />
            {fieldErrors.graduation_year && <p className="mt-1 text-xs text-destructive">{fieldErrors.graduation_year}</p>}
          </div>
          <div>
            <label htmlFor="pp_cgpa" className={labelCls}>CGPA (0–10)</label>
            <input id="pp_cgpa" type="number" step="0.01" min="0" max="10" className={inputCls} value={form.cgpa} onChange={(e) => setField('cgpa', e.target.value)} />
            {fieldErrors.cgpa && <p className="mt-1 text-xs text-destructive">{fieldErrors.cgpa}</p>}
          </div>
        </div>
      </section>

      {/* 3. Skills */}
      <section className={sectionCls}>
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">3. Skills</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pp_tech_skills" className={labelCls}>Technical Skills * (comma-separated)</label>
            <input id="pp_tech_skills" className={inputCls} value={form.technical_skills} onChange={(e) => setField('technical_skills', e.target.value)} placeholder="Python, React, SQL, Docker" />
            {fieldErrors.technical_skills && <p className="mt-1 text-xs text-destructive">{fieldErrors.technical_skills}</p>}
          </div>
          <div>
            <label htmlFor="pp_soft_skills" className={labelCls}>Soft Skills (comma-separated)</label>
            <input id="pp_soft_skills" className={inputCls} value={form.soft_skills} onChange={(e) => setField('soft_skills', e.target.value)} placeholder="Communication, Teamwork" />
          </div>
        </div>
      </section>

      {/* 4. Experience & Projects */}
      <section className={sectionCls}>
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">4. Experience &amp; Projects</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pp_exp_type" className={labelCls}>Experience Type *</label>
            <select id="pp_exp_type" className={inputCls} value={form.experience_type} onChange={(e) => setField('experience_type', e.target.value)}>
              {EXPERIENCE_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {fieldErrors.experience_type && <p className="mt-1 text-xs text-destructive">{fieldErrors.experience_type}</p>}
          </div>
          <div>
            <label htmlFor="pp_exp_years" className={labelCls}>Experience Years</label>
            <input id="pp_exp_years" type="number" step="0.5" min="0" max="60" className={inputCls} value={form.experience_years} onChange={(e) => setField('experience_years', e.target.value)} />
            {fieldErrors.experience_years && <p className="mt-1 text-xs text-destructive">{fieldErrors.experience_years}</p>}
          </div>
        </div>

        {/* Experience Details */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Work Experience</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setField('experience_details', [
                  ...form.experience_details,
                  { company: '', role: '', start_date: '', end_date: '', description: '' },
                ])
              }
            >
              <Plus className="mr-1 h-3.5 w-3.5" /> Add Experience
            </Button>
          </div>
          {form.experience_details.map((item, idx) => (
            <div key={idx} className="grid gap-2 rounded-xl border border-border bg-muted/20 p-3 sm:grid-cols-2">
              <input className={inputCls} placeholder="Company" value={item.company} onChange={(e) => {
                const next = [...form.experience_details];
                next[idx] = { ...next[idx], company: e.target.value };
                setField('experience_details', next);
              }} />
              <input className={inputCls} placeholder="Role" value={item.role} onChange={(e) => {
                const next = [...form.experience_details];
                next[idx] = { ...next[idx], role: e.target.value };
                setField('experience_details', next);
              }} />
              <input className={inputCls} placeholder="Start (e.g. 2024-06)" value={item.start_date} onChange={(e) => {
                const next = [...form.experience_details];
                next[idx] = { ...next[idx], start_date: e.target.value };
                setField('experience_details', next);
              }} />
              <input className={inputCls} placeholder="End (e.g. Present)" value={item.end_date} onChange={(e) => {
                const next = [...form.experience_details];
                next[idx] = { ...next[idx], end_date: e.target.value };
                setField('experience_details', next);
              }} />
              <textarea className={`${inputCls} sm:col-span-2`} rows={2} placeholder="Description" value={item.description} onChange={(e) => {
                const next = [...form.experience_details];
                next[idx] = { ...next[idx], description: e.target.value };
                setField('experience_details', next);
              }} />
              <div className="flex justify-end sm:col-span-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setField('experience_details', form.experience_details.filter((_, i) => i !== idx))}>
                  <Trash2 className="mr-1 h-3.5 w-3.5 text-destructive" /> Remove
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Projects */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Projects</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setField('projects', [
                  ...form.projects,
                  { title: '', description: '', tech_stack: '', url: '' },
                ])
              }
            >
              <Plus className="mr-1 h-3.5 w-3.5" /> Add Project
            </Button>
          </div>
          {form.projects.map((item, idx) => (
            <div key={idx} className="grid gap-2 rounded-xl border border-border bg-muted/20 p-3 sm:grid-cols-2">
              <input className={inputCls} placeholder="Project Title" value={item.title} onChange={(e) => {
                const next = [...form.projects];
                next[idx] = { ...next[idx], title: e.target.value };
                setField('projects', next);
              }} />
              <input className={inputCls} placeholder="Project URL (https://...)" value={item.url} onChange={(e) => {
                const next = [...form.projects];
                next[idx] = { ...next[idx], url: e.target.value };
                setField('projects', next);
              }} />
              <input className={`${inputCls} sm:col-span-2`} placeholder="Technologies (comma-separated)" value={item.tech_stack} onChange={(e) => {
                const next = [...form.projects];
                next[idx] = { ...next[idx], tech_stack: e.target.value };
                setField('projects', next);
              }} />
              <textarea className={`${inputCls} sm:col-span-2`} rows={2} placeholder="Description" value={item.description} onChange={(e) => {
                const next = [...form.projects];
                next[idx] = { ...next[idx], description: e.target.value };
                setField('projects', next);
              }} />
              <div className="flex justify-end sm:col-span-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setField('projects', form.projects.filter((_, i) => i !== idx))}>
                  <Trash2 className="mr-1 h-3.5 w-3.5 text-destructive" /> Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Job Preferences */}
      <section className={sectionCls}>
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">5. Job Preferences</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pp_pref_role" className={labelCls}>Preferred Role *</label>
            <input id="pp_pref_role" className={inputCls} value={form.preferred_role} onChange={(e) => setField('preferred_role', e.target.value)} placeholder="Python Backend Developer" />
          </div>
          <div>
            <label htmlFor="pp_pref_industry" className={labelCls}>Preferred Industry</label>
            <input id="pp_pref_industry" className={inputCls} value={form.preferred_industry} onChange={(e) => setField('preferred_industry', e.target.value)} placeholder="Software / FinTech" />
          </div>
          <div>
            <label htmlFor="pp_pref_loc" className={labelCls}>Preferred Locations * (comma-separated)</label>
            <input id="pp_pref_loc" className={inputCls} value={form.preferred_location} onChange={(e) => setField('preferred_location', e.target.value)} placeholder="Chennai, Bengaluru, Remote" />
          </div>
          <div>
            <label htmlFor="pp_salary" className={labelCls}>Expected Salary</label>
            <input id="pp_salary" type="number" min="0" className={inputCls} value={form.expected_salary} onChange={(e) => setField('expected_salary', e.target.value)} />
            {fieldErrors.expected_salary && <p className="mt-1 text-xs text-destructive">{fieldErrors.expected_salary}</p>}
          </div>
          <div>
            <span className={labelCls}>Work Mode *</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {WORK_MODES.map((mode) => {
                const active = form.work_mode.some((v) => v.toLowerCase() === mode.toLowerCase());
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => toggleMulti('work_mode', mode)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active ? 'border-blue-600 bg-blue-600 text-white' : 'border-border bg-background hover:bg-accent'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <span className={labelCls}>Employment Type *</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {EMPLOYMENT_TYPES.map((type) => {
                const active = form.employment_type.some((v) => v.toLowerCase() === type.toLowerCase());
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleMulti('employment_type', type)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active ? 'border-blue-600 bg-blue-600 text-white' : 'border-border bg-background hover:bg-accent'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Additional Information */}
      <section className={sectionCls}>
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">6. Additional Information</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="pp_languages" className={labelCls}>Languages (comma-separated)</label>
            <input id="pp_languages" className={inputCls} value={form.languages} onChange={(e) => setField('languages', e.target.value)} placeholder="English, Tamil" />
          </div>
          <div>
            <label htmlFor="pp_linkedin" className={labelCls}>LinkedIn URL</label>
            <input id="pp_linkedin" type="url" className={inputCls} value={form.linkedin_url} onChange={(e) => setField('linkedin_url', e.target.value)} placeholder="https://linkedin.com/in/..." />
            {fieldErrors.linkedin_url && <p className="mt-1 text-xs text-destructive">{fieldErrors.linkedin_url}</p>}
          </div>
          <div>
            <label htmlFor="pp_github" className={labelCls}>GitHub URL</label>
            <input id="pp_github" type="url" className={inputCls} value={form.github_url} onChange={(e) => setField('github_url', e.target.value)} placeholder="https://github.com/..." />
            {fieldErrors.github_url && <p className="mt-1 text-xs text-destructive">{fieldErrors.github_url}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pp_portfolio" className={labelCls}>Portfolio URL</label>
            <input id="pp_portfolio" type="url" className={inputCls} value={form.portfolio_url} onChange={(e) => setField('portfolio_url', e.target.value)} placeholder="https://yourportfolio.com" />
            {fieldErrors.portfolio_url && <p className="mt-1 text-xs text-destructive">{fieldErrors.portfolio_url}</p>}
          </div>
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap justify-end gap-2 pb-4">
        <Button type="button" variant="outline" disabled={saving || submitting} onClick={handleSaveDraft}>
          <Save className="mr-1.5 h-4 w-4" />
          {saving ? 'Saving...' : 'Save Draft'}
        </Button>
        <Button type="button" disabled={saving || submitting} onClick={handleSubmitProfile}>
          <Send className="mr-1.5 h-4 w-4" />
          {submitting ? 'Submitting...' : 'Submit Profile'}
        </Button>
      </div>
    </div>
  );
}
