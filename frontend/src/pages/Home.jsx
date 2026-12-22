import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowRight,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  FileText,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import jobTrackLogo from '@/assets/JobTrack_Logo_Square_80.png';

const FEATURES = [
  {
    title: 'Job Application Tracking',
    description:
      'Keep every application, company, role, and status organized in one structured workspace.',
    icon: BriefcaseBusiness,
  },
  {
    title: 'Job Search',
    description:
      'Discover new opportunities and save promising roles directly into your pipeline.',
    icon: Search,
  },
  {
    title: 'Analytics Dashboard',
    description:
      'Visualize response rates, interview stages, and application trends at a glance.',
    icon: BarChart3,
  },
  {
    title: 'Resume Upload and Management',
    description:
      'Attach and manage tailored resumes for each application without losing track of versions.',
    icon: FileText,
  },
  {
    title: 'Notifications',
    description:
      'Stay updated on interview schedules, status changes, and important reminders.',
    icon: Bell,
  },
  {
    title: 'Profile and Account Settings',
    description:
      'Customize your timezone, profile details, and account security preferences.',
    icon: Settings,
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create an account',
    description: 'Sign up in seconds as a job seeker or company recruiter.',
  },
  {
    step: '02',
    title: 'Add job applications',
    description: 'Log companies, roles, applied dates, notes, and resumes.',
  },
  {
    step: '03',
    title: 'Track application status',
    description: 'Move applications from Applied to Phone Screen, Interview, and Offer.',
  },
  {
    step: '04',
    title: 'Analyze job search progress',
    description: 'Use built-in analytics to spot what works and stay focused.',
  },
];

const ROLES = [
  {
    role: 'USER',
    title: 'Job Seekers',
    description: 'Manage personal job applications, resumes, job search, and analytics.',
    icon: Users,
  },
  {
    role: 'HR',
    title: 'Company Recruiters',
    description: 'Verified HR accounts manage and review recruitment pipelines.',
    icon: UserCheck,
  },
  {
    role: 'ADMIN',
    title: 'Platform Administrators',
    description: 'Manage users, verify HR registrations, and monitor system activity.',
    icon: ShieldCheck,
  },
];

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <Helmet>
        <title>JobTrack | AI-Powered Job Application Tracker</title>

        <meta
          name="description"
          content="Manage job applications, discover opportunities, organize resumes, and track interview progress with JobTrack."
        />

        <meta name="robots" content="index, follow" />

        <meta property="og:type" content="website" />
        <meta
          property="og:title"
          content="JobTrack | AI-Powered Job Application Tracker"
        />
        <meta
          property="og:description"
          content="Organize your job search, track applications, and manage your career journey with JobTrack."
        />
        <meta
          property="og:image"
          content="/JobTrack_Logo_Square.png"
        />

        <meta name="twitter:card" content="summary" />
      </Helmet>

      <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      {/* 1. Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <img
              src={jobTrackLogo}
              alt="JobTrack Logo"
              width="36"
              height="36"
              className="h-9 w-9 rounded-lg object-contain"
            />
            <span className="text-lg font-extrabold tracking-tight text-[#13203B]">
              JobTrack
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#top" className="transition hover:text-[#13203B]">
              Home
            </a>
            <a href="#features" className="transition hover:text-[#13203B]">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-[#13203B]">
              How It Works
            </a>
            <a href="#pricing" className="transition hover:text-[#13203B]">
              Pricing
            </a>
            <a href="#about" className="transition hover:text-[#13203B]">
              About
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-[#13203B] transition hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-[#13203B] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e325c]"
            >
              Get Started
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-slate-700">
              <a href="#top" onClick={() => setMobileMenuOpen(false)}>Home</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>Pricing</a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
              <div className="mt-2 flex gap-2 border-t border-slate-100 pt-3">
                <Link
                  to="/login"
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-center font-semibold text-[#13203B]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="flex-1 rounded-lg bg-[#13203B] py-2 text-center font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>
       <main id="main-content">
      {/* 2. Hero Section */}
      <section className="bg-gradient-to-b from-[#13203B] via-[#17284a] to-[#1e325c] px-4 py-20 text-white sm:px-6 lg:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-block rounded-full bg-[#FFC845]/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#FFC845]">
            Job Application Management Platform
          </span>
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Take Control of Your Job Search Journey.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Stop managing your job applications in scattered spreadsheets. Track every
            application, organize interviews, monitor your progress, and move closer to
            your dream job — all in one place.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFC845] px-6 py-3.5 text-sm font-bold text-[#13203B] shadow-lg transition hover:bg-[#ffd66e] sm:w-auto"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex w-full items-center justify-center rounded-xl border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10 sm:w-auto"
            >
              Explore Features
            </a>
          </div>
        </div>
      </section>

      {/* 3. About JobTrack */}
      <section id="about" className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-[#13203B] sm:text-3xl">
          About JobTrack
        </h2>
        <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
          JobTrack is a centralized job application management platform that helps job
          seekers organize applications, track interview progress, and manage career
          opportunities with clarity and confidence.
        </p>
      </section>

      {/* 4. Features Section */}
      <section id="features" className="bg-white px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#13203B] sm:text-3xl">
              Everything You Need to Stay Organized
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Built to simplify every stage of your job search.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ title, description, icon: Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#13203B] text-[#FFC845]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#13203B]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#13203B] sm:text-3xl">
            How It Works
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Get started in four simple steps.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ step, title, description }) => (
            <div
              key={step}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="text-xs font-extrabold tracking-widest text-indigo-600">
                STEP {step}
              </span>
              <h3 className="mt-2 text-base font-bold text-[#13203B]">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </section>


      {/* 6. Pricing Section */}
      <section id="pricing" className="bg-white px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#13203B] sm:text-3xl">
              Simple and Transparent Pricing
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Start organizing your job search with JobTrack.
            </p>
            <span className="mt-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Demo pricing — payment integration not enabled
            </span>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7">
              <h3 className="text-xl font-bold text-[#13203B]">Free</h3>
              <p className="mt-2 text-sm text-slate-600">
                Get started with your job search.
              </p>
              <p className="mt-5 text-3xl font-extrabold text-[#13203B]">
                ₹0 <span className="text-sm font-medium text-slate-500">/ month</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                <li>✓ Job application tracking</li>
                <li>✓ Job search and recommendations</li>
                <li>✓ Resume management</li>
                <li>✓ Application analytics</li>
              </ul>
              <Link
                to="/register"
                className="mt-8 inline-flex w-full justify-center rounded-xl bg-[#13203B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1e325c]"
              >
                Get Started Free
              </Link>
            </div>

            <div className="rounded-2xl border-2 border-indigo-500 bg-white p-7 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Future Plan
              </span>
              <h3 className="mt-2 text-xl font-bold text-[#13203B]">Pro</h3>
              <p className="mt-2 text-sm text-slate-600">
                An advanced plan concept for future development.
              </p>
              <p className="mt-5 text-3xl font-extrabold text-[#13203B]">
                Coming Soon
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                <li>✓ Advanced job search insights</li>
                <li>✓ Enhanced analytics concept</li>
                <li>✓ Additional career tools</li>
                <li>✓ Future premium features</li>
              </ul>
              <button
                type="button"
                disabled
                className="mt-8 w-full cursor-not-allowed rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-500"
              >
                Coming Soon
              </button>
            </div>
          </div>
        </div>
      </section>


      {/* 6. Role-Based Access */}
      <section className="bg-white px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#13203B] sm:text-3xl">
              Role-Based Access
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Dedicated portals tailored to every role.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {ROLES.map(({ role, title, description, icon: Icon }) => (
              <div
                key={role}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold tracking-wider text-indigo-600">
                      {role}
                    </span>
                    <h3 className="text-base font-bold text-[#13203B]">{title}</h3>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Call To Action */}
      <section className="bg-[#13203B] px-4 py-16 text-center text-white sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Your Next Opportunity Starts Here.
          </h2>
          <p className="mt-3 text-sm text-slate-300 sm:text-base">
            Create your free JobTrack account and take charge of your career pipeline.
          </p>
          <Link
            to="/register"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#FFC845] px-6 py-3.5 text-sm font-bold text-[#13203B] shadow-lg transition hover:bg-[#ffd66e]"
          >
            Start Your Journey
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
      </main>

      {/* 8. Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <img
              src={jobTrackLogo}
              alt="JobTrack Logo"
              width="28"
              height="28"
              className="h-7 w-7 rounded object-contain"
            />
            <div>
              <p className="text-sm font-bold text-[#13203B]">JobTrack</p>
              <p className="text-xs text-slate-500">
                Centralized job application &amp; interview tracker.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
            <a href="#features" className="hover:text-[#13203B]">Features</a>
            <a href="#how-it-works" className="hover:text-[#13203B]">How It Works</a>
            <a href="#about" className="hover:text-[#13203B]">About</a>
            <Link to="/login" className="hover:text-[#13203B]">Login</Link>
            <Link to="/register" className="hover:text-[#13203B]">Register</Link>
          </div>

          <p className="text-xs text-slate-500">
            © 2026 JobTrack. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
     </>
  );
}
