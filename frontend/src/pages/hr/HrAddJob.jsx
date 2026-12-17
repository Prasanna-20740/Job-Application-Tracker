import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../../services/api';

const EXPERIENCE_LEVELS = ['Fresher', '0-1 years', '1-3 years', '3-5 years', '5+ years'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const WORK_MODES = ['Onsite', 'Remote', 'Hybrid'];

export default function HrAddJob() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    company_name: '',
    description: '',
    required_skills: '',
    experience_level: '1-3 years',
    employment_type: 'Full-time',
    work_mode: 'Onsite',
    location: '',
    vacancies: 1,
    application_deadline: '',
    min_salary: '',
    max_salary: '',
    qualification: '',
    responsibilities: '',
    benefits: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        if (isEdit) {
          const res = await api.get(`/hr/jobs/${id}`);
          const job = res.data?.job;
          if (active && job) {
            setForm({
              title: job.title || '',
              company_name: job.company_name || '',
              description: job.description || '',
              required_skills: job.required_skills || '',
              experience_level: job.experience_level || '1-3 years',
              employment_type: job.employment_type || 'Full-time',
              work_mode: job.work_mode || 'Onsite',
              location: job.location || '',
              vacancies: job.vacancies ?? 1,
              application_deadline: job.application_deadline || '',
              min_salary: job.min_salary ?? '',
              max_salary: job.max_salary ?? '',
              qualification: job.qualification || '',
              responsibilities: job.responsibilities || '',
              benefits: job.benefits || '',
            });
          }
        } else {
          const res = await api.get('/hr/dashboard');
          if (active && res.data?.company_name) {
            setForm((prev) => ({ ...prev, company_name: res.data.company_name }));
          }
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Failed to load job details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function submitJob(targetStatus) {
    setError('');
    if (
      !form.title.trim() ||
      !form.company_name.trim() ||
      !form.description.trim() ||
      !form.required_skills.trim() ||
      !form.location.trim() ||
      !form.application_deadline
    ) {
      setError('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        vacancies: Number(form.vacancies),
        min_salary: form.min_salary === '' ? null : Number(form.min_salary),
        max_salary: form.max_salary === '' ? null : Number(form.max_salary),
        status: targetStatus,
      };

      if (isEdit) {
        await api.put(`/hr/jobs/${id}`, payload);
        toast.success('Job updated successfully');
      } else {
        await api.post('/hr/jobs', payload);
        toast.success(
          targetStatus === 'PUBLISHED'
            ? 'Job published successfully'
            : 'Job saved as draft',
        );
      }
      navigate('/hr/jobs');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading job form...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isEdit ? 'Edit Job Opening' : 'Add Job Opening'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a draft or publish a job opening directly.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitJob('DRAFT');
        }}
        className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Job Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Senior Backend Developer"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Company Name *</label>
            <input
              type="text"
              value={form.company_name}
              onChange={(e) => handleChange('company_name', e.target.value)}
              placeholder="Acme Technologies"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Job Description *</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Describe the role, team, and impact..."
            className="w-full rounded-lg border border-input bg-background p-3 text-sm"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Required Skills *</label>
          <input
            type="text"
            value={form.required_skills}
            onChange={(e) => handleChange('required_skills', e.target.value)}
            placeholder="Python, Flask, PostgreSQL, React"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Experience Level *</label>
            <select
              value={form.experience_level}
              onChange={(e) => handleChange('experience_level', e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Employment Type *</label>
            <select
              value={form.employment_type}
              onChange={(e) => handleChange('employment_type', e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Work Mode *</label>
            <select
              value={form.work_mode}
              onChange={(e) => handleChange('work_mode', e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              {WORK_MODES.map((mode) => (
                <option key={mode} value={mode}>{mode}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Job Location *</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="Bengaluru, India"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Number of Vacancies *</label>
            <input
              type="number"
              min={1}
              value={form.vacancies}
              onChange={(e) => handleChange('vacancies', e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Application Deadline *</label>
            <input
              type="date"
              value={form.application_deadline}
              onChange={(e) => handleChange('application_deadline', e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Minimum Salary (Optional)</label>
            <input
              type="number"
              value={form.min_salary}
              onChange={(e) => handleChange('min_salary', e.target.value)}
              placeholder="600000"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Maximum Salary (Optional)</label>
            <input
              type="number"
              value={form.max_salary}
              onChange={(e) => handleChange('max_salary', e.target.value)}
              placeholder="1200000"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Qualification (Optional)</label>
            <input
              type="text"
              value={form.qualification}
              onChange={(e) => handleChange('qualification', e.target.value)}
              placeholder="B.Tech / B.E. in CS"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Responsibilities (Optional)</label>
            <textarea
              rows={3}
              value={form.responsibilities}
              onChange={(e) => handleChange('responsibilities', e.target.value)}
              className="w-full rounded-lg border border-input bg-background p-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Benefits (Optional)</label>
            <textarea
              rows={3}
              value={form.benefits}
              onChange={(e) => handleChange('benefits', e.target.value)}
              className="w-full rounded-lg border border-input bg-background p-3 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save as Draft'}
          </button>
          {!isEdit && (
            <button
              type="button"
              disabled={saving}
              onClick={() => submitJob('PUBLISHED')}
              className="rounded-lg bg-[#13203B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1e325c] disabled:opacity-50"
            >
              {saving ? 'Publishing...' : 'Publish Job'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
