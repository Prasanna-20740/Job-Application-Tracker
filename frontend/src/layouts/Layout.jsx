import { Link, Outlet, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';


function Layout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate('/login', { replace: true });
    }
  }

  const navLinkClass =
    'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground';

  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-foreground">
      <Toaster position="top-right" richColors closeButton />
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <h2 className="text-xl font-bold tracking-tight">
            Job Application Tracker
          </h2>

          <nav className="flex flex-wrap items-center gap-2">
            <Link to="/" className={navLinkClass}>
              Home
            </Link>

            <Link to="/dashboard" className={navLinkClass}>
              Dashboard
            </Link>

            <Link to="/applications" className={navLinkClass}>
              Applications
            </Link>

            <Link to="/components-demo" className={navLinkClass}>
              Components Demo
            </Link>

            <ThemeToggle />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
            >
              Logout
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-border py-4 text-center text-sm text-muted-foreground">
        Job Application Tracker © 2026
      </footer>
    </div>
  );
}

export default Layout;