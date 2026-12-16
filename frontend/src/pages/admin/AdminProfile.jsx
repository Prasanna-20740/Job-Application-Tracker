import { ShieldCheck, Mail, UserRound } from 'lucide-react';
import useAuth from '../../hooks/useAuth';

export default function AdminProfile() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Administrator account details.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserRound className="h-4 w-4 text-indigo-500" />
            Username
          </div>
          <p className="mt-2 font-semibold">{user?.username || '—'}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="h-4 w-4 text-indigo-500" />
            Email
          </div>
          <p className="mt-2 font-semibold">{user?.email || '—'}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-indigo-500" />
            Role
          </div>
          <p className="mt-2 font-semibold">{user?.role || 'ADMIN'}</p>
        </div>
      </div>
    </div>
  );
}
