
import { useEffect, useState } from 'react';
import {
  Search,
  MapPin,
  BriefcaseBusiness,
  ExternalLink,
  LoaderCircle,
  SearchX,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';

import { searchJobs } from '../services/jobSearchService';
import ApplicationForm from '../components/applications/ApplicationForm';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';

function formatSalary(min, max) {
  if (!min && !max) return 'Salary not disclosed';

  const format = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  if (min && max) {
    return `${format(min)} - ${format(max)} / year`;
  }

  return min ? `From ${format(min)} / year` : `Up to ${format(max)} / year`;
}

export default function JobSearch() {
  const [keyword, setKeyword] = useState('React Developer');
  const [location, setLocation] = useState('Chennai');

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const [selectedJob, setSelectedJob] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Debounced job search
  useEffect(() => {
    const trimmedKeyword = keyword.trim();
    const trimmedLocation = location.trim();

    if (!trimmedKeyword || !trimmedLocation) {
      const resetTimer = setTimeout(() => {
        setJobs([]);
        setSearched(false);
        setError('');
      }, 0);
      return () => clearTimeout(resetTimer);
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');

      try {
        const data = await searchJobs(trimmedKeyword, trimmedLocation);

        if (!cancelled) {
          setJobs(data.results || []);
          setSearched(true);
        }
      } catch (err) {
        if (!cancelled) {
          setJobs([]);
          setSearched(true);
          setError(
            err.response?.data?.error ||
              'Unable to fetch jobs. Please try again.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [keyword, location]);

  function handleTrackJob(job) {
    setSelectedJob({
      company: job.company || '',
      role: job.title || '',
      status: 'APPLIED',
      date: new Date().toLocaleDateString('en-CA'),
      notes: `Location: ${job.location || location}\nJob link: ${job.redirect_url || ''}`,
    });

    setDialogOpen(true);
  }

  function handleApplicationAdded() {
    setDialogOpen(false);
    setSelectedJob(null);
    toast.success('Job added to your applications successfully!');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Job Search
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Discover jobs and track interesting opportunities.
        </p>
      </div>

      {/* Search filters */}
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 shadow-sm md:grid-cols-[1fr_1fr_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Job title or keyword"
            className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>

        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Location"
            className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>

        <Button disabled={!keyword.trim() || !location.trim() || loading}>
          {loading ? (
            <LoaderCircle className="mr-2 size-4 animate-spin" />
          ) : (
            <Search className="mr-2 size-4" />
          )}
          {loading ? 'Searching...' : 'Search'}
        </Button>
      </div>

      {/* Results heading */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Search Results</h2>
        {searched && (
          <span className="text-sm text-muted-foreground">
            {jobs.length} jobs found
          </span>
        )}
      </div>

      {loading && jobs.length === 0 && (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
          <LoaderCircle className="size-5 animate-spin" />
          Searching jobs...
        </div>
      )}

{error && (
  <div className="flex flex-col items-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center">
    <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-destructive/10">
      <SearchX className="size-7 text-destructive" />
    </div>

    <h3 className="font-semibold">Unable to find jobs</h3>

    <p className="mt-2 max-w-md text-sm text-muted-foreground">
      {error}
    </p>

    <Button
      variant="outline"
      className="mt-5"
      onClick={() => {
        setError('');
        setSearched(false);
        setKeyword((current) => `${current}`);
      }}
    >
      <RefreshCw className="mr-2 size-4" />
      Try Again
    </Button>
  </div>
)}

{!loading && !error && searched && jobs.length === 0 && (
  <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
    <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-muted">
      <SearchX className="size-8 text-muted-foreground" />
    </div>

    <h3 className="text-lg font-semibold">
      No jobs found
    </h3>

    <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
      We couldn't find jobs matching "{keyword}" in "{location}".
      Try a different job title or location.
    </p>

    <Button
      variant="outline"
      className="mt-5"
      onClick={() => {
        setKeyword('');
        setLocation('');
      }}
    >
      <RefreshCw className="mr-2 size-4" />
      Clear Search
    </Button>
  </div>
)}

{!loading && !error && !searched && jobs.length === 0 && (
  <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
    <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/10">
      <Sparkles className="size-8 text-primary" />
    </div>

    <h3 className="text-lg font-semibold">
      Discover Your Next Opportunity
    </h3>

    <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
      Search for jobs by role and location.
      Explore opportunities and add interesting jobs
      directly to your application tracker.
    </p>

    <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary">
      <Search className="size-4" />
      Start searching to discover jobs
    </p>
  </div>
)}

      {/* Job cards */}
      <div className="grid gap-4">
        {jobs.map((job, index) => (
          <article
            key={`${job.company}-${job.title}-${index}`}
            className="rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row">
              <div className="min-w-0 space-y-2">
                <h3 className="text-lg font-semibold">
                  {job.title}
                </h3>

                <p className="font-medium text-primary">
                  {job.company || 'Company not specified'}
                </p>

                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="size-4" />
                    {job.location || location}
                  </span>

                  <span className="flex items-center gap-1">
                    <BriefcaseBusiness className="size-4" />
                    {formatSalary(job.salary_min, job.salary_max)}
                  </span>
                </div>

                {job.description && (
                  <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
                    {job.description}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-row items-center gap-2 sm:flex-col sm:items-end">
                <Button onClick={() => handleTrackJob(job)}>
                  Track This Job
                </Button>

                {job.redirect_url && (
                  <a
                    href={job.redirect_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
                  >
                    View Job
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Pre-filled application form */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Track Job Application</DialogTitle>
            <DialogDescription>
              Review the job details and save this opportunity.
            </DialogDescription>
          </DialogHeader>

          {selectedJob && (
            <ApplicationForm
              initialData={selectedJob}
              onSuccess={handleApplicationAdded}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
