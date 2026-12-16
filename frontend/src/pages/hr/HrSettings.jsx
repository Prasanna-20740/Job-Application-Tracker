import { UserCheck } from 'lucide-react';
import useAuth from '../../hooks/useAuth';

export default function HrSettings() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">HR Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Recruitment portal preferences and access status.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <UserCheck className="h-5 w-5 text-teal-500" />
          <div>
            <p className="font-semibold">HR Portal Access</p>
            <p className="text-sm text-muted-foreground">
              Signed in as {user?.email || 'HR'} with {user?.role || 'HR'} privileges.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
