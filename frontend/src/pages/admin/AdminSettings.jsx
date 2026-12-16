import { ShieldCheck } from 'lucide-react';
import useAuth from '../../hooks/useAuth';

export default function AdminSettings() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Administration portal preferences and security status.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-indigo-500" />
          <div>
            <p className="font-semibold">Role-Based Access Control</p>
            <p className="text-sm text-muted-foreground">
              Signed in as {user?.email || 'Admin'} with {user?.role || 'ADMIN'} privileges.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
