
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';

import {
  getSettings,
  updateProfile,
  changePassword,
  saveSlackWebhook,
  deleteSlackWebhook,
} from '../services/settingsService';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'Asia/Singapore',
  'Asia/Dubai',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
];

const inputClass =
  'mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20';

const cardClass =
  'rounded-xl border bg-card p-5 shadow-sm sm:p-6';

function Settings() {
  const [loading, setLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [slackSaving, setSlackSaving] = useState(false);
  const [slackDeleting, setSlackDeleting] = useState(false);

  const [profile, setProfile] = useState({
    username: '',
    email: '',
    timezone: 'Asia/Kolkata',
    preferred_location: '',
  });

  const [password, setPassword] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [webhookUrl, setWebhookUrl] = useState('');
  const [slackConfigured, setSlackConfigured] = useState(false);

  useEffect(() => {
    let isMounted = true;

    getSettings()
      .then((data) => {
        if (!isMounted) return;

        setProfile({
          username: data.user?.username ?? '',
          email: data.user?.email ?? '',
          timezone: data.user?.timezone ?? 'Asia/Kolkata',
          preferred_location:
            data.user?.preferred_location ?? '',
        });

        setSlackConfigured(
          Boolean(data.user?.slack_webhook_configured)
        );
      })
      .catch((error) => {
        if (!isMounted) return;

        console.error('Settings loading error:', error);
        toast.error(
          error.response?.data?.error ?? 'Unable to load settings'
        );
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();

    if (!profile.username.trim() || !profile.email.trim()) {
      toast.error('Username and email are required');
      return;
    }

    if (profile.preferred_location.length > 120) {
      toast.error('Preferred location must not exceed 120 characters');
      return;
    }

    try {
      setProfileSaving(true);

      const response = await updateProfile({
        username: profile.username.trim(),
        email: profile.email.trim(),
        timezone: profile.timezone,
        preferred_location: profile.preferred_location.trim(),
      });

      if (response.user) {
        setProfile({
          username: response.user.username ?? '',
          email: response.user.email ?? '',
          timezone: response.user.timezone ?? 'Asia/Kolkata',
          preferred_location:
            response.user.preferred_location ?? '',
        });
      }

      toast.success(
        response.message ?? 'Profile updated successfully'
      );
    } catch (error) {
      toast.error(
        error.response?.data?.error ?? 'Unable to update profile'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;

    setPassword((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    if (!password.current_password || !password.new_password) {
      toast.error('Please complete all password fields');
      return;
    }

    if (password.new_password.length < 8) {
      toast.error('New password must contain at least 8 characters');
      return;
    }

    if (password.new_password !== password.confirm_password) {
      toast.error('New password and confirmation do not match');
      return;
    }

    if (password.current_password === password.new_password) {
      toast.error('New password must be different from current password');
      return;
    }

    try {
      setPasswordSaving(true);

      const response = await changePassword({
        current_password: password.current_password,
        new_password: password.new_password,
      });

      setPassword({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });

      toast.success(
        response.message ?? 'Password changed successfully'
      );
    } catch (error) {
      toast.error(
        error.response?.data?.error ?? 'Unable to change password'
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSlackSubmit = async (event) => {
    event.preventDefault();

    if (!webhookUrl.trim()) {
      toast.error('Please enter a Slack webhook URL');
      return;
    }

    try {
      setSlackSaving(true);

      const response = await saveSlackWebhook(webhookUrl.trim());

      setSlackConfigured(
        Boolean(response.slack_webhook_configured)
      );
      setWebhookUrl('');

      toast.success(
        response.message ?? 'Slack webhook saved successfully'
      );
    } catch (error) {
      toast.error(
        error.response?.data?.error ?? 'Unable to save Slack webhook'
      );
    } finally {
      setSlackSaving(false);
    }
  };

  const handleSlackDelete = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to remove the Slack webhook?'
    );

    if (!confirmed) return;

    try {
      setSlackDeleting(true);

      const response = await deleteSlackWebhook();

      setSlackConfigured(false);
      setWebhookUrl('');

      toast.success(
        response.message ?? 'Slack webhook removed successfully'
      );
    } catch (error) {
      toast.error(
        error.response?.data?.error ?? 'Unable to remove Slack webhook'
      );
    } finally {
      setSlackDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div>
          <div className="h-8 w-48 rounded bg-muted" />
          <div className="mt-2 h-4 w-72 max-w-full rounded bg-muted" />
        </div>

        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-48 rounded-xl border bg-muted/40"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account, security and integrations.
        </p>
      </div>

      {/* Profile Settings */}
      <section className={cardClass}>
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Profile Settings</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Update your account information, timezone and preferred job location.
          </p>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="username" className="text-sm font-medium">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                maxLength={100}
                required
                value={profile.username}
                onChange={handleProfileChange}
                className={inputClass}
                placeholder="Enter your username"
              />
            </div>

            <div>
              <label htmlFor="email" className="text-sm font-medium">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                maxLength={150}
                required
                value={profile.email}
                onChange={handleProfileChange}
                className={inputClass}
                placeholder="Enter your email"
              />
            </div>
          </div>

          <div>
            <label htmlFor="timezone" className="text-sm font-medium">
              Timezone
            </label>
            <select
              id="timezone"
              name="timezone"
              value={profile.timezone}
              onChange={handleProfileChange}
              className={inputClass}
            >
              {!TIMEZONES.includes(profile.timezone) && (
                <option value={profile.timezone}>
                  {profile.timezone}
                </option>
              )}

              {TIMEZONES.map((timezone) => (
                <option key={timezone} value={timezone}>
                  {timezone.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          {/* Preferred Job Location */}
          <div>
            <label
              htmlFor="preferred_location"
              className="text-sm font-medium"
            >
              Preferred Job Location
            </label>

            <input
              id="preferred_location"
              name="preferred_location"
              type="text"
              maxLength={120}
              value={profile.preferred_location}
              onChange={handleProfileChange}
              className={inputClass}
              placeholder="Example: Chennai, Bengaluru, Remote"
            />

            <p className="mt-2 text-xs text-muted-foreground">
              Used to improve your AI job recommendations.
              Leave blank if you are open to any location.
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={profileSaving}>
              {profileSaving ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </section>

      {/* Password Settings */}
      <section className={cardClass}>
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Change Password</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a strong password with at least 8 characters.
          </p>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="current_password"
              className="text-sm font-medium"
            >
              Current Password
            </label>
            <input
              id="current_password"
              name="current_password"
              type="password"
              autoComplete="current-password"
              required
              value={password.current_password}
              onChange={handlePasswordChange}
              className={inputClass}
              placeholder="Enter current password"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new_password"
                className="text-sm font-medium"
              >
                New Password
              </label>
              <input
                id="new_password"
                name="new_password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password.new_password}
                onChange={handlePasswordChange}
                className={inputClass}
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              <label
                htmlFor="confirm_password"
                className="text-sm font-medium"
              >
                Confirm New Password
              </label>
              <input
                id="confirm_password"
                name="confirm_password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password.confirm_password}
                onChange={handlePasswordChange}
                className={inputClass}
                placeholder="Re-enter new password"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={passwordSaving}>
              {passwordSaving ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>
      </section>

      {/* Slack Integration */}
      <section className={cardClass}>
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Slack Integration</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Connect a Slack incoming webhook to receive notifications.
          </p>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
              slackConfigured
                ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            {slackConfigured ? 'Connected' : 'Not Connected'}
          </span>

          {slackConfigured && (
            <span className="text-xs text-muted-foreground">
              Webhook URL is securely stored.
            </span>
          )}
        </div>

        <form onSubmit={handleSlackSubmit} className="space-y-4">
          <div>
            <label htmlFor="webhook_url" className="text-sm font-medium">
              Slack Incoming Webhook URL
            </label>
            <input
              id="webhook_url"
              type="url"
              value={webhookUrl}
              onChange={(event) => setWebhookUrl(event.target.value)}
              className={inputClass}
              placeholder="https://hooks.slack.com/services/..."
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Enter a new URL to configure or replace your existing webhook.
              The saved URL is never displayed.
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {slackConfigured && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleSlackDelete}
                disabled={slackDeleting || slackSaving}
              >
                {slackDeleting ? 'Removing...' : 'Remove Webhook'}
              </Button>
            )}

            <Button
              type="submit"
              disabled={slackSaving || slackDeleting || !webhookUrl.trim()}
            >
              {slackSaving ? 'Saving...' : 'Save Webhook'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default Settings;
