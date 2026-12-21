
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  BriefcaseBusiness,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  X,
  Search,
  UserRound,
} from 'lucide-react';

import useAuth from '../hooks/useAuth';
import { ThemeToggle } from '@/components/ThemeToggle';
import NotificationBell from '../components/common/NotificationBell';

import jobTrackLogo from '@/assets/JobTrack_Logo_Square_80.png';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'USER'] },
  { to: '/job-openings', label: 'New Job Openings', icon: BriefcaseBusiness, roles: ['ADMIN', 'USER'] },
  { to: '/recommended-jobs', label: 'Recommended Jobs', icon: Sparkles, roles: ['USER'] },
  { to: '/my-applications', label: 'My Applications', icon: ClipboardCheck, roles: ['ADMIN', 'USER'] },
  { to: '/applications', label: 'Applications', icon: Briefcase, roles: ['ADMIN', 'USER'] },
  { to: '/job-search', label: 'Job Search', icon: Search, roles: ['ADMIN', 'USER'] },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['ADMIN', 'USER'] },
  { to: '/profile', label: 'My Profile', icon: UserRound, roles: ['ADMIN', 'USER'] },
];

function LogoMark() {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 p-1 ring-1 ring-white/15">
      <img
        src={jobTrackLogo}
        alt="JobTrack Logo"
        width="40"
        height="40"
        decoding="async"
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function SidebarContent({ variant = 'aside', onNavigate, onLogout }) {
  const { user } = useAuth();
  const role = user?.role || 'USER';
  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const isDrawer = variant === 'drawer';

  const showText = isDrawer ? 'block' : 'hidden lg:block';

  const itemLayout = isDrawer
    ? 'justify-start gap-3 px-3'
    : 'justify-center gap-0 px-0 lg:justify-start lg:gap-3 lg:px-3';

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#13203B] text-white">

      {/* Brand */}
      <div
        className={`flex h-[72px] shrink-0 items-center border-b border-white/10 ${
          isDrawer
            ? 'px-5'
            : 'justify-center px-0 lg:justify-start lg:px-5'
        }`}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-3"
        >
          <LogoMark />

          <div className={`${showText} min-w-0`}>
            <span className="block truncate text-base font-bold tracking-tight">
              JobTrack
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wider text-white/45">
              Application Manager
            </span>
          </div>
        </NavLink>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Primary navigation"
        className={`flex-1 space-y-1 overflow-y-auto py-4 ${
          isDrawer ? 'px-3' : 'px-2 lg:px-3'
        }`}
      >
        <h2
          className={`${showText} mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40`}
        >
          Main Menu
        </h2>

        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={label}
            aria-label={label}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                'group flex items-center rounded-lg py-2.5 text-sm font-medium transition',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC845]',
                itemLayout,
                isActive
                  ? 'bg-[#FFC845] text-[#13203B] font-semibold shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
              ].join(' ')
            }
          >
            <Icon className="h-4 w-4 shrink-0" />

            <span className={`${showText} truncate`}>
              {label}
            </span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom Section */}
      <div
        className={`shrink-0 border-t border-white/10 ${
          isDrawer ? 'p-3' : 'p-2 lg:p-3'
        }`}
      >
        {/* Tablet Icon Logout */}
        {!isDrawer && (
          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            aria-label="Logout"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFC845] text-[#13203B] transition-all hover:bg-[#FFD66E] lg:hidden"
          >
            <LogOut className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

function Layout() {
  const { logout, user, isImpersonating, stopImpersonation } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const role = user?.role || 'USER';
  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentPage =
    navItems.find((item) =>
      item.end
        ? location.pathname === item.to
        : location.pathname.startsWith(item.to)
    )?.label ?? 'JobTrack';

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

  // Close drawer when screen becomes tablet/desktop
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');

    const onChange = (e) => e.matches && setDrawerOpen(false);

    mq.addEventListener('change', onChange);

    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Escape key + body scroll lock
  useEffect(() => {
    if (!drawerOpen) return undefined;

    const onKeyDown = (e) =>
      e.key === 'Escape' && setDrawerOpen(false);

    document.addEventListener('keydown', onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-background text-foreground">


      {/* Tablet + Desktop Sidebar */}
      <aside aria-label="Primary sidebar" className="fixed inset-y-0 left-0 z-30 hidden h-dvh w-16 border-r border-white/10 shadow-lg md:block lg:w-64">
        <SidebarContent
          variant="aside"
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${
          drawerOpen
            ? 'pointer-events-auto'
            : 'pointer-events-none'
        }`}
        aria-hidden={!drawerOpen}
      >
        {/* Overlay */}
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setDrawerOpen(false)}
          className={`absolute inset-0 bg-black/55 backdrop-blur-sm transition-opacity duration-300 ${
            drawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Drawer */}
        <div
          className={`absolute inset-y-0 left-0 h-dvh w-[85%] max-w-[280px] shadow-2xl transition-transform duration-300 ease-out ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute right-3 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <SidebarContent
            variant="drawer"
            onNavigate={() => setDrawerOpen(false)}
            onLogout={handleLogout}
          />
        </div>
      </div>

      {/* Main Content Column */}
      <div className="flex min-h-dvh min-w-0 flex-col md:pl-16 lg:pl-64">

        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 shadow-sm backdrop-blur-xl">

          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-5 lg:px-8">

            {/* Mobile: Hamburger + Logo */}
            <div className="flex min-w-0 items-center gap-2.5 md:hidden">

              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:border-[#FFC845] hover:bg-[#FFC845]/10"
              >
                <Menu className="h-5 w-5" />
              </button>

              <NavLink
                to="/"
                className="flex min-w-0 items-center gap-2"
              >
                <LogoMark />

                <span className="truncate text-sm font-semibold">
                  JobTrack
                </span>
              </NavLink>
            </div>

            {/* Tablet + Desktop: Current Page */}
            <div className="hidden min-w-0 md:block">
              <p className="text-xs font-medium text-muted-foreground">
                Workspace
              </p>

              <h2 className="mt-0.5 truncate text-lg font-semibold tracking-tight">
                {currentPage}
              </h2>
            </div>

            {/* Right-side Actions */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <NotificationBell />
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
          </div>

          {/* Accent Line */}
          <div className="h-0.5 w-full bg-gradient-to-r from-[#FFC845] via-[#FFC845]/40 to-transparent" />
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
        {/* Main Content */}
        <main className="w-full min-w-0 flex-1 px-4 py-5 text-sm sm:px-5 sm:py-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-border bg-background/50 px-4 py-4 text-center text-xs text-muted-foreground sm:px-5 lg:px-8">
          © 2026 JobTrack. All rights reserved.
        </footer>

      </div>
    </div>
  );
}

export default Layout;
