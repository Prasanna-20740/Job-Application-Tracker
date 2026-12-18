import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { ThemeToggle } from '@/components/ThemeToggle';
import NotificationBell from '../components/common/NotificationBell';
import jobTrackLogo from '@/assets/JobTrack_Logo_Square_80.png';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', subtitle: 'Platform overview and management', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', subtitle: 'Manage registered accounts', icon: Users },
  { to: '/admin/users?role=HR', label: 'HR Management', subtitle: 'Company recruiter accounts', icon: UserCheck },
  { to: '/admin/hr-verification', label: 'HR Verification', subtitle: 'Approve or reject HR requests', icon: ShieldCheck },
  { to: '/admin/jobs', label: 'Job Management', subtitle: 'All HR job postings', icon: Briefcase },
  { to: '/admin/applications', label: 'Applications', subtitle: 'Platform-wide submissions', icon: FileCheck },
  { to: '/admin/activity', label: 'Activity Logs', subtitle: 'Recent audit trail events', icon: Activity },
  { to: '/admin/profile', label: 'Admin Profile', subtitle: 'Account details and role access', icon: UserRound },
  { to: '/admin/settings', label: 'Settings', subtitle: 'Security and preferences', icon: Settings },
];

export default function AdminLayout() {
  const {
  logout,
  user,
  isImpersonating,
  stopImpersonation,
} = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const currentPath = `${location.pathname}${location.search}`;
  const currentNav = ADMIN_NAV.find((item) => item.to === currentPath) || ADMIN_NAV[0];
  const headerTitle = currentNav.to === '/admin/dashboard' ? 'Admin Dashboard' : currentNav.label;

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const handleStopImpersonation = () => {
    try {
      setMenuOpen(false);
      stopImpersonation();
      navigate('/admin/dashboard', { replace: true });
    } catch (error) {
      console.error('Failed to stop impersonation:', error);
    }
  };

  return (
    <div className="flex min-h-screen overflow-x-clip bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Admin sidebar"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#13203B] text-white transition-all duration-200 md:flex ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src={jobTrackLogo}
              alt="JobTrack"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-xl object-cover"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight">JobTrack</p>
                <p className="truncate text-[11px] text-white/60">Admin Portal</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-2.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = currentPath === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  active
                    ? 'bg-blue-600/90 text-white shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside aria-label="Admin sidebar" className="relative z-10 flex w-64 flex-col bg-[#13203B] text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2.5">
                <img src={jobTrackLogo} alt="JobTrack" width={32} height={32} className="h-8 w-8 rounded-lg" />
                <div>
                  <p className="text-sm font-bold leading-tight">JobTrack</p>
                  <p className="text-[11px] text-white/60">Admin Portal</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 text-white/70 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-3">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-blue-600/90 text-white'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Admin / {currentNav.label}
              </p>
              <div className="flex items-baseline gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">{headerTitle}</h1>
                <span className="hidden truncate text-xs text-muted-foreground lg:inline">
                  • {currentNav.subtitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <ThemeToggle />

            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-medium shadow-2xs transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                  {(user?.username || 'A')[0].toUpperCase()}
                </span>
                <span className="hidden max-w-[100px] truncate sm:inline">{user?.username || 'Admin'}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-card p-1.5 shadow-lg"
                >
                  <div className="border-b border-border px-2.5 py-2">
                    <p className="truncate text-xs font-semibold">{user?.username || 'Admin'}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{user?.email || 'Administrator'}</p>
                  </div>
                  {isImpersonating && (
                    <button
                      type="button"
                      onClick={handleStopImpersonation}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg border border-amber-500/30 px-2.5 py-2 text-xs font-medium text-amber-600 hover:bg-amber-500/10"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Stop Impersonation
                    </button>
                  )}
                  <NavLink
                    to="/admin/profile"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-accent"
                  >
                    <UserRound className="h-3.5 w-3.5" /> Admin Profile
                  </NavLink>
                  <NavLink
                    to="/admin/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-accent"
                  >
                    <Settings className="h-3.5 w-3.5" /> Settings
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-border px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-500/10"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
