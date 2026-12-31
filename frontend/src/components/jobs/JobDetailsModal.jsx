import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  FileText,
  GraduationCap,
  Loader2,
  MapPin,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../services/api';
import { Button } from '@/components/ui/button';

const SCORE_TONE = (score) => {
  if (score >= 75) {
    return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  }
  if (score >= 50) {
    return 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300';
  }
  return 'border-slate-400/40 bg-slate-500/10 text-slate-700 dark:text-slate-300';
};

function parseSkillsList(requiredSkills) {
  if (Array.isArray(requiredSkills)) return requiredSkills.filter(Boolean);
  if (typeof requiredSkills === 'string') {
    return requiredSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function formatSalary(minSalary, maxSalary) {
  if (!minSalary && !maxSalary) return 'Not specified';
  if (minSalary && maxSalary) return `₹${minSalary} – ₹${maxSalary}`;
  return minSalary ? `From ₹${minSalary}` : `Up to ₹${maxSalary}`;
}

export default function JobDetailsModal(props) {
  if (!props.open || !props.jobId) return null;
  return <JobDetailsModalContent key={props.jobId} {...props} />;
}

function JobDetailsModalContent({
  open,
  jobId,
  initialJob = null,
  match = null,
  alreadyApplied = false,
  onClose,
  onApplied,
}) {
  const [job, setJob] = useState(initialJob);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [view, setView] = useState('details'); // 'details' | 'apply' | 'success'
  const [isApplied, setIsApplied] = useState(Boolean(alreadyApplied || initialJob?.already_applied));

  const [profileInfo, setProfileInfo] = useState(null);
  const [resumeInfo, setResumeInfo] = useState(null);
  const [loadingResume, setLoadingResume] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');

  // Fetch fresh job details on mount
  useEffect(() => {
    let active = true;
    async function fetchJob() {
      try {
        const res = await api.get(`/jobs/${jobId}`);
        if (!active) return;
        const fetched = res.data?.job || null;
        if (fetched) {
          setJob(fetched);
          if (fetched.already_applied) setIsApplied(true);
        }
      } catch (err) {
        if (!active) return;
        setLoadError(err.response?.data?.error || 'Unable to load full job details.');
      } finally {
        if (active) setLoadingJob(false);
      }
    }

    fetchJob();
    return () => {
      active = false;
    };
  }, [jobId]);

  // Body scroll lock & ESC key dismissal
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e) {
      if (e.key === 'Escape' && !applying) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, applying, onClose]);

  async function handleStartApply() {
    if (isApplied) return;
    setView('apply');
    setApplyError('');
    setLoadingResume(true);
    try {
      const res = await api.get('/user/resume');
      setProfileInfo(res.data?.profile || null);
      setResumeInfo(res.data?.resume || null);
    } catch (err) {
      setApplyError(
        err.response?.data?.error || 'Unable to load your profile and resume details.'
      );
    } finally {
      setLoadingResume(false);
    }
  }

  async function handleResumeUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExt = ['.pdf', '.doc', '.docx'];
    const lowerName = file.name.toLowerCase();
    if (!allowedExt.some((ext) => lowerName.endsWith(ext))) {
      setApplyError('Please upload a PDF, DOC, or DOCX file.');
      e.target.value = '';
      return;
    }

    setUploadingResume(true);
    setApplyError('');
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
      const msg = err.response?.data?.error || 'Failed to upload resume.';
      setApplyError(msg);
      toast.error(msg);
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  }

  async function handleSubmitApplication() {
    if (applying || uploadingResume || isApplied) return;
    setApplying(true);
    setApplyError('');
    try {
      await api.post(`/jobs/${jobId}/apply`, {
        resume_path: resumeInfo?.resume_path || null,
      });
      setIsApplied(true);
      setView('success');
      toast.success('Application submitted successfully!');
      if (onApplied) {
        onApplied(jobId);
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Unable to submit application.';
      setApplyError(msg);
      toast.error(msg);
    } finally {
      setApplying(false);
    }
  }

  if (!open) return null;

  const score = match?.score != null ? Math.round(match.score) : null;
  const matchedSkills = match?.matched_skills || [];
  const missingSkills = match?.missing_skills || [];
  const requiredSkillsList = parseSkillsList(job?.required_skills);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] animate-in fade-in duration-150 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !applying) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-details-modal-title"
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="job-details-modal-title"
                className="truncate text-lg font-bold tracking-tight text-foreground sm:text-xl"
              >
                {job?.title || 'Job Details'}
              </h2>
              {score !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${SCORE_TONE(
                    score
                  )}`}
                >
                  <Sparkles className="h-3 w-3" />
                  {score}% Match
                </span>
              )}
              {isApplied && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Already Applied
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm font-medium text-muted-foreground">
              {job?.company_name || 'Loading company...'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={applying}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {view === 'success' ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-foreground">Application Submitted!</h3>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Your application for <strong className="text-foreground">{job?.title}</strong> at{' '}
                <strong className="text-foreground">{job?.company_name}</strong> has been sent.
                You can track its status in your Applications page.
              </p>
              <Button type="button" className="mt-6" onClick={onClose}>
                Back to Recommendations
              </Button>
            </div>
          ) : view === 'apply' ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setView('details')}
                disabled={applying}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Job Details
              </button>

              <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
                <p className="font-semibold text-foreground">Applying for {job?.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {job?.company_name} · {job?.location} ({job?.work_mode})
                </p>
              </div>

              {loadingResume ? (
                <div className="flex items-center gap-2 rounded-xl border border-border p-4 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading your profile and resume...
                </div>
              ) : (
                <>
                  {profileInfo && (
                    <div className="rounded-xl border border-border bg-card p-4 text-sm space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Applicant Information
                      </p>
                      <p className="pt-1">
                        <span className="font-medium">Name:</span> {profileInfo.username}
                      </p>
                      <p>
                        <span className="font-medium">Email:</span> {profileInfo.email}
                      </p>
                    </div>
                  )}

                  <div className="rounded-xl border border-border bg-card p-4 text-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 font-semibold text-foreground">
                        <FileText className="h-4 w-4 text-blue-600" />
                        Resume to Submit
                      </p>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium transition hover:bg-accent">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingResume
                          ? 'Uploading...'
                          : resumeInfo?.has_resume
                            ? 'Replace Resume'
                            : 'Upload Resume'}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={handleResumeUpload}
                          disabled={uploadingResume || applying}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {resumeInfo?.has_resume ? (
                      <p className="break-all rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        Selected: {resumeInfo.resume_filename}
                      </p>
                    ) : (
                      <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                        No uploaded resume found. Upload a PDF, DOC, or DOCX above (optional if not required).
                      </p>
                    )}
                  </div>
                </>
              )}

              {applyError && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
                >
                  {applyError}
                </div>
              )}
            </div>
          ) : (
            <>
              {loadError && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  {loadError} Showing summary information.
                </div>
              )}

              {/* Key Metadata Grid */}
              <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-muted/25 p-4 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2 text-foreground">
                  <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>
                    <strong>Location:</strong> {job?.location || '—'} ({job?.work_mode || '—'})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <Briefcase className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>
                    <strong>Experience:</strong> {job?.experience_level || '—'} ·{' '}
                    {job?.employment_type || '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>
                    <strong>Deadline:</strong> {job?.application_deadline || 'Not specified'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>
                    <strong>Vacancies:</strong> {job?.vacancies ?? '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>
                    <strong>Salary:</strong> {formatSalary(job?.min_salary, job?.max_salary)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <GraduationCap className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>
                    <strong>Qualification:</strong> {job?.qualification || 'Not specified'}
                  </span>
                </div>
              </div>

              {/* AI Skill Match Breakdown */}
              {(matchedSkills.length > 0 || missingSkills.length > 0) && (
                <div className="space-y-2.5 rounded-xl border border-border bg-card p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    AI Skill Match Summary
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedSkills.map((skill) => (
                      <span
                        key={`match-${skill}`}
                        className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                      >
                        ✓ {skill}
                      </span>
                    ))}
                    {missingSkills.map((skill) => (
                      <span
                        key={`miss-${skill}`}
                        className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
                      >
                        + {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Required Technical Skills */}
              {requiredSkillsList.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">Required Technical Skills</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {requiredSkillsList.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Job Description */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">Job Description</h3>
                {loadingJob && !job?.description ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading full description...
                  </div>
                ) : (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {job?.description || 'No description provided.'}
                  </p>
                )}
              </div>

              {job?.responsibilities && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">Responsibilities</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {job.responsibilities}
                  </p>
                </div>
              )}

              {job?.benefits && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">Benefits</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {job.benefits}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {view !== 'success' && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border bg-muted/20 px-5 py-3.5 sm:px-6">
            <Button type="button" variant="outline" onClick={onClose} disabled={applying}>
              Close
            </Button>
            {view === 'details' ? (
              <button
                type="button"
                disabled={isApplied}
                onClick={handleStartApply}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#13203B] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#1e325c] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#FFC845] dark:text-[#13203B] dark:hover:bg-[#ffd66e]"
              >
                {isApplied ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Already Applied
                  </>
                ) : (
                  'Apply Now'
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={applying || uploadingResume || loadingResume || isApplied}
                onClick={handleSubmitApplication}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#13203B] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#1e325c] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#FFC845] dark:text-[#13203B] dark:hover:bg-[#ffd66e]"
              >
                {applying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Submit Application'
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
