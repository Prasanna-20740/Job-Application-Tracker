import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, CalendarDays, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';
import useAuth from '../hooks/useAuth';

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resumeInfo, setResumeInfo] = useState(null);
  const [profileInfo, setProfileInfo] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadJob() {
      try {
        const res = await api.get(`/jobs/${id}`);
        if (active) setJob(res.data?.job || null);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Job opening not found.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadJob();
    return () => {
      active = false;
    };
  }, [id]);

  async function openApplyModal() {
    setConfirmOpen(true);
    try {
      const res = await api.get('/user/resume');
      setProfileInfo(res.data?.profile || null);
      setResumeInfo(res.data?.resume || null);
    } catch {
      toast.error('Unable to load your profile and resume details.');
    }
  }

  async function handleResumeUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/user/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResumeInfo({
        has_resume: true,
        resume_path: res.data?.resume_path,
        resume_filename: res.data?.resume_filename,
      });
      toast.success('Resume uploaded and ready to submit.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload resume.');
    } finally {
      setUploadingResume(false);
    }
  }

  async function handleApply() {
    setApplying(true);
    try {
      await api.post(`/jobs/${id}/apply`, {
        resume_path: resumeInfo?.resume_path || null,
      });
      toast.success('Application submitted successfully!');
      setConfirmOpen(false);
      navigate('/applications');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Unable to submit application.');
    } finally {
      setApplying(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading job details...</p>;
  if (error || !job) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error || 'Job not found.'}
        </div>
        <Link to="/job-openings" className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Job Openings
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/job-openings" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Job Openings
      </Link>

      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{job.title}</h1>
            <p className="mt-1 text-base font-medium text-muted-foreground">{job.company_name}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {job.location} ({job.work_mode})</span>
              <span className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> {job.experience_level} • {job.employment_type}</span>
              <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> Deadline: {job.application_deadline}</span>
            </div>
          </div>

          {user?.role === 'USER' && (
            <button
              type="button"
              disabled={applying || job.already_applied}
              onClick={openApplyModal}
              className="shrink-0 rounded-xl bg-[#13203B] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e325c] disabled:opacity-50"
            >
              {job.already_applied ? 'Already Applied' : 'Apply Now'}
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-5 text-sm sm:grid-cols-3">
          <p><strong>Vacancies:</strong> {job.vacancies}</p>
          <p><strong>Salary Range:</strong> {job.min_salary || job.max_salary ? `${job.min_salary ?? '—'} – ${job.max_salary ?? '—'}` : 'Not specified'}</p>
          <p><strong>Qualification:</strong> {job.qualification || 'Not specified'}</p>
        </div>

        <div className="mt-6 space-y-4 border-t border-border pt-5 text-sm">
          <div>
            <h2 className="font-semibold">Required Skills</h2>
            <p className="mt-1 text-muted-foreground">{job.required_skills}</p>
          </div>
          <div>
            <h2 className="font-semibold">Job Description</h2>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{job.description}</p>
          </div>
          {job.responsibilities && (
            <div>
              <h2 className="font-semibold">Responsibilities</h2>
              <p className="mt-1 whitespace-pre-line text-muted-foreground">{job.responsibilities}</p>
            </div>
          )}
          {job.benefits && (
            <div>
              <h2 className="font-semibold">Benefits</h2>
              <p className="mt-1 whitespace-pre-line text-muted-foreground">{job.benefits}</p>
            </div>
          )}
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
            <div>
              <h2 className="text-lg font-bold">Confirm Application</h2>
              <p className="text-sm text-muted-foreground">
                Applying for <span className="font-medium text-foreground">{job.title}</span> at {job.company_name}
              </p>
            </div>

            {profileInfo && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm space-y-1">
                <p><span className="font-medium">Applicant:</span> {profileInfo.username}</p>
                <p><span className="font-medium">Email:</span> {profileInfo.email}</p>
              </div>
            )}

            <div className="rounded-lg border border-border p-3 text-sm space-y-2">
              <p className="font-medium">Resume to Submit</p>
              {resumeInfo?.has_resume ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 break-all">
                  Selected: {resumeInfo.resume_filename}
                </p>
              ) : (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  No uploaded resume found. Upload a PDF, DOC, or DOCX below.
                </p>
              )}
              <label className="inline-block cursor-pointer rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent">
                {uploadingResume ? 'Uploading...' : resumeInfo?.has_resume ? 'Replace Resume' : 'Upload Resume'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleResumeUpload}
                  disabled={uploadingResume}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={applying}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={applying || uploadingResume}
                className="rounded-lg bg-[#13203B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e325c] disabled:opacity-50"
              >
                {applying ? 'Submitting...' : 'Confirm & Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
