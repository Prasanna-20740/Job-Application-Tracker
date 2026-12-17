import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { ThemeToggle } from '@/components/ThemeToggle';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
  { to: '/admin/hr-verification', label: 'HR Verification', icon: ShieldCheck },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/users?role=HR', label: 'HR Management', icon: ShieldCheck },
  { to: '/admin/activity', label: 'Application Statistics', icon: Activity },
  { to: '/admin/profile', label: 'Profile', icon: UserRound },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentFull = `${location.pathname}${location.search}`;
  const currentPage =
    ADMIN_NAV.find((item) => item.to === currentFull)?.label ??
    ADMIN_NAV.find((item) => location.pathname.startsWith(item.to.split('?')[0]))?.label ??
    'Admin Portal';

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setDrawerOpen(false);
      navigate('/login', { replace: true });
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside aria-label="Admin sidebar" className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#13203B] text-white md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFC845] text-[#13203B]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">JobTrack Admin</p>
            <p className="text-[11px] text-white/60">Administration Portal</p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-3">
          {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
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
          <aside aria-label="Admin sidebar" className="relative z-10 flex w-64 flex-col bg-[#13203B] text-white">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <span className="font-bold">JobTrack Admin</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-3">
              {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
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
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-border p-2 md:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h2 className="truncate text-lg font-bold tracking-tight">{currentPage}</h2>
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
          </div>
          <div className="h-0.5 w-full bg-gradient-to-r from-[#FFC845] via-[#FFC845]/40 to-transparent" />
        </header>

        <main className="w-full min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
