import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BriefcaseBusiness,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  UserCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { ThemeToggle } from '@/components/ThemeToggle';

const HR_NAV = [
  { to: '/hr/dashboard', label: 'HR Dashboard', icon: LayoutDashboard },
  { to: '/hr/jobs/new', label: 'Add Job', icon: PlusCircle },
  { to: '/hr/jobs', label: 'My Job Openings', icon: BriefcaseBusiness },
  { to: '/hr/applications', label: 'Applicants', icon: Users },
  { to: '/hr/profile', label: 'Profile', icon: UserRound },
  { to: '/hr/settings', label: 'Settings', icon: Settings },
];

export default function HrLayout() {
  const {
  logout,
  user,
  isImpersonating,
  stopImpersonation,
} = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentFull = `${location.pathname}${location.search}`;
  const currentPage =
    HR_NAV.find((item) => item.to === currentFull)?.label ??
    HR_NAV.find((item) => location.pathname.startsWith(item.to.split('?')[0]))?.label ??
    'HR Portal';

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setDrawerOpen(false);
      navigate('/login', { replace: true });
    }
  }

  function handleStopImpersonation() {
  try {
    stopImpersonation();
    navigate('/admin/dashboard', { replace: true });
  } catch (error) {
    console.error('Failed to stop impersonation:', error);
  }
}

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside aria-label="HR sidebar" className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#13203B] text-white md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFC845] text-[#13203B]">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">JobTrack HR</p>
            <p className="text-[11px] text-white/60">Recruitment Portal</p>
          </div>
        </div>

        <nav aria-label="HR navigation" className="flex-1 space-y-1 p-3">
          {HR_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  currentFull === to
                    ? 'bg-[#FFC845] text-[#13203B] font-semibold shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside aria-label="HR sidebar" className="relative z-10 flex w-64 flex-col bg-[#13203B] text-white">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <span className="font-bold">JobTrack HR</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="HR navigation" className="flex-1 space-y-1 p-3">
              {HR_NAV.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setDrawerOpen(false)}
                  className={
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      currentFull === to
                        ? 'bg-[#FFC845] text-[#13203B] font-semibold'
                        : 'text-slate-300 hover:bg-white/10'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg border border-border p-2 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold tracking-tight">{currentPage}</h2>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>
                {isImpersonating && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-3">
            <div>
              <p className="font-semibold text-amber-700 dark:text-amber-400">
                Impersonation Active
              </p>
              <p className="text-xs text-muted-foreground">
                You are viewing this application as {user?.username || user?.email}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleStopImpersonation}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
            >
              Stop Impersonation
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
