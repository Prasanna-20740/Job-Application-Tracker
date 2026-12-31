
import {
  memo,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import {
  UserRound,
  Mail,
  Globe,
  ShieldCheck,
  Settings,
  LoaderCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

import { Button } from '../components/ui/button';
import { getSettings } from '../services/settingsService';
import useAuth from '../hooks/useAuth';
import SettingsPage from './Settings';
import ProfessionalProfileForm from '../components/profile/ProfessionalProfileForm';

// Memoized personal information card
const ProfileDetailCard = memo(function ProfileDetailCard({ item }) {
  const Icon = item.icon;

  return (
    <div className="group rounded-2xl border bg-muted/20 p-5 transition-all duration-200 hover:border-primary/40 hover:bg-primary/[0.03] hover:shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-110">
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold">{item.label}</p>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {item.description}
          </p>
        </div>
      </div>

      <p className="mt-5 break-words text-sm font-semibold text-foreground">
        {item.value || 'Not available'}
      </p>
    </div>
  );
});

function Profile() {
  const { user: authUser } = useAuth();
  const isUserRole = authUser?.role === 'USER';
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const response = await getSettings();
        if (active) setUser(response.user);
      } catch (error) {
        toast.error(
          error.response?.data?.error ?? 'Unable to load profile'
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Memoized profile initials
  const initials = useMemo(() => {
    const username = user?.username || 'U';

    return username
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [user?.username]);

  // Memoized personal information
  const details = useMemo(
    () => [
      {
        label: 'Username',
        value: user?.username,
        icon: UserRound,
        description: 'Your display name',
      },
      {
        label: 'Email Address',
        value: user?.email,
        icon: Mail,
        description: 'Your registered email',
      },
      {
        label: 'Timezone',
        value: user?.timezone,
        icon: Globe,
        description: 'Your preferred timezone',
      },
    ],
    [user?.username, user?.email, user?.timezone]
  );

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle className="h-9 w-9 animate-spin text-primary" />

          <p className="text-sm font-medium text-muted-foreground">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  // Empty profile state
  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border bg-card p-10 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
          <UserRound className="h-7 w-7 text-muted-foreground" />
        </div>

        <h2 className="text-lg font-semibold">
          Profile unavailable
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          Profile information could not be loaded. Please try again from settings.
        </p>

        <Button
          render={<Link to="/settings" />}
          className="mt-6"
        >
          Open Settings
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-10">

      {/* Page Heading */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
            <Sparkles className="h-4 w-4" />
            Account Overview
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            My Profile
          </h1>

          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            View your personal information and manage your JobTrack account.
          </p>
        </div>

      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === 'profile'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          Profile Overview
        </button>
        {isUserRole && (
          <button
            type="button"
            onClick={() => setActiveTab('professional')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === 'professional'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            Professional Profile
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === 'settings'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          Account &amp; Settings
        </button>
      </div>

      {activeTab === 'settings' ? (
        <SettingsPage />
      ) : activeTab === 'professional' && isUserRole ? (
        <ProfessionalProfileForm />
      ) : (
        <>

      {/* Profile Hero */}
      <section className="group relative overflow-hidden rounded-3xl border bg-card shadow-sm transition-all duration-300 hover:shadow-lg">
        <div className="relative h-36 overflow-hidden bg-gradient-to-r from-blue-950 via-indigo-800 to-violet-700 sm:h-44">
          <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -right-2 -top-16 h-52 w-52 rounded-full border border-white/10" />
          <div className="absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-white/5 blur-2xl" />

          <div className="absolute right-8 top-8 hidden items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-md sm:flex">
            <Sparkles className="h-3.5 w-3.5" />
            JobTrack Member
          </div>
        </div>

        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl border-[5px] border-card bg-gradient-to-br from-blue-600 to-violet-600 text-3xl font-bold text-white shadow-xl transition-transform duration-300 group-hover:scale-105 sm:h-32 sm:w-32 sm:text-4xl">
                {initials}
              </div>

              <div className="pb-1">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {user.username}
                </h2>

                <p className="mt-1 break-all text-sm text-muted-foreground">
                  {user.email}
                </p>

                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-600 dark:text-green-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Account Active
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Account Summary */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="group flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-500/10 text-green-600 transition-transform group-hover:scale-110 dark:text-green-400">
            <ShieldCheck className="h-7 w-7" />
          </div>

          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">
              Account Status
            </p>

            <p className="mt-1 text-lg font-bold">Active</p>

            <p className="mt-0.5 text-xs text-muted-foreground">
              Your profile is available
            </p>
          </div>
        </div>

        <div className="group flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 transition-transform group-hover:scale-110 dark:text-blue-400">
            <Settings className="h-7 w-7" />
          </div>

          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">
              Slack Integration
            </p>

            <p className="mt-1 text-lg font-bold">
              {user.slack_webhook_configured
                ? 'Connected'
                : 'Not Connected'}
            </p>

            <p className="mt-0.5 text-xs text-muted-foreground">
              {user.slack_webhook_configured
                ? 'Notifications integration configured'
                : 'Connect Slack from settings'}
            </p>
          </div>
        </div>
      </section>

      {/* Personal Information */}
      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-col gap-2 border-b p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              Personal Information
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Your registered account details.
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserRound className="h-5 w-5" />
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          {details.map((item) => (
            <ProfileDetailCard
              key={item.label}
              item={item}
            />
          ))}
        </div>
      </section>

      {/* Account Preferences */}
      <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/[0.08] via-card to-card p-6 shadow-sm sm:p-8">
        <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-primary/5 blur-2xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Settings className="h-6 w-6" />
            </div>

            <div>
              <h2 className="text-lg font-bold">
                Account Preferences
              </h2>

              <p className="mt-1 max-w-lg text-sm leading-6 text-muted-foreground">
                Manage your password, timezone, profile information and Slack integrations.
              </p>
            </div>
          </div>
        </div>
      </section>
        </>
      )}

    </div>
  );
}

export default Profile;
