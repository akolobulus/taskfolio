import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { sendPasswordResetEmail, updateProfile, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import type { ItemFilter, TodoList } from '../types/todo';

interface ProfileSettingsViewProps {
  user: User;
  lists: TodoList[];
  darkMode: boolean;
  onToggleDarkMode: () => void;
  defaultFilter: ItemFilter;
  onChangeDefaultFilter: (filter: ItemFilter) => void;
  onProfileUpdated: (displayName: string) => void;
  onBackToLists: () => void;
  onLogout: () => Promise<void>;
}

function getInitials(name: string | null, email: string | null): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatCreatedDate(creationTime?: string): string | null {
  if (!creationTime) return null;
  const parsed = new Date(creationTime);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProfileSettingsView({
  user,
  lists,
  darkMode,
  onToggleDarkMode,
  defaultFilter,
  onChangeDefaultFilter,
  onProfileUpdated,
  onBackToLists,
  onLogout,
}: ProfileSettingsViewProps) {
  const [displayNameInput, setDisplayNameInput] = useState(user.displayName ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const [sendingReset, setSendingReset] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setDisplayNameInput(user.displayName ?? '');
    setAvatarFailed(false);
  }, [user.uid, user.displayName, user.photoURL]);

  const totalOpenTasks = useMemo(
    () => lists.reduce((sum, list) => sum + Math.max(0, list.openCount || 0), 0),
    [lists]
  );

  const providerLabels = useMemo(() => {
    const ids = user.providerData?.map((p) => p.providerId).filter(Boolean) ?? [];
    if (ids.length === 0) return 'Account';
    return ids
      .map((id) => {
        if (id === 'google.com') return 'Google';
        if (id === 'password') return 'Email & password';
        return id;
      })
      .join(' · ');
  }, [user.providerData]);

  const hasPasswordProvider = useMemo(
    () => Boolean(user.providerData?.some((p) => p.providerId === 'password')),
    [user.providerData]
  );

  const joinedLabel = formatCreatedDate(user.metadata?.creationTime);
  const initials = getInitials(user.displayName, user.email);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = displayNameInput.trim();
    if (trimmed.length > 80) {
      setProfileError('Display name must be 80 characters or fewer.');
      return;
    }

    setProfileError(null);
    setProfileSuccess(null);
    setSavingProfile(true);
    try {
      await updateProfile(user, { displayName: trimmed || null });
      onProfileUpdated(trimmed);
      setProfileSuccess(trimmed ? 'Display name updated.' : 'Display name cleared.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!user.email) return;
    setResetError(null);
    setResetSuccess(null);
    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setResetSuccess(`Password reset instructions sent to ${user.email}.`);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
      {/* Header & Back link */}
      <div className="space-y-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onBackToLists}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to my lists
        </button>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Profile &amp; Settings
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Manage your account details, workspace appearance, and list preferences.
          </p>
        </div>
      </div>

      {/* Profile Section */}
      <section aria-labelledby="profile-heading" className="space-y-4">
        <h2
          id="profile-heading"
          className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          Profile
        </h2>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-200 dark:divide-slate-800">
          {/* Identity Overview */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-blue-600 text-white font-display font-semibold text-lg flex items-center justify-center overflow-hidden shrink-0">
              {user.photoURL && !avatarFailed ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || user.email || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span aria-hidden="true">{initials}</span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user.displayName || user.email || 'Account'}
              </p>
              {user.email && (
                <p className="text-sm text-slate-600 dark:text-slate-300 truncate">{user.email}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-0.5">
                <span>{providerLabels}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {lists.length} {lists.length === 1 ? 'list' : 'lists'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {totalOpenTasks} open {totalOpenTasks === 1 ? 'task' : 'tasks'}
                </span>
                {joinedLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Joined {joinedLabel}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Display Name Form */}
          <form onSubmit={handleSaveProfile} className="p-5 sm:p-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="profile-display-name"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Display name
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Shown in the workspace header while you are signed in.
              </p>
              <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={80}
                  value={displayNameInput}
                  onChange={(e) => {
                    setDisplayNameInput(e.target.value);
                    if (profileError) setProfileError(null);
                    if (profileSuccess) setProfileSuccess(null);
                  }}
                  placeholder="Add your name"
                  className="flex-1 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save name'}
                </button>
              </div>
            </div>

            {profileError && (
              <div
                role="alert"
                className="flex items-start gap-2 text-xs text-red-600 dark:text-red-400"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{profileSuccess}</span>
              </div>
            )}
          </form>

          {/* Password Reset (for email/password accounts) */}
          {hasPasswordProvider && user.email && (
            <div className="p-5 sm:p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Password
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Receive a password reset link at {user.email}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSendResetEmail}
                  disabled={sendingReset}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-4 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  {sendingReset ? 'Sending...' : 'Send password reset email'}
                </button>
              </div>

              {resetError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs text-red-600 dark:text-red-400"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-400"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{resetSuccess}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Settings Section */}
      <section id="settings" aria-labelledby="settings-heading" className="space-y-4">
        <h2
          id="settings-heading"
          className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          Settings
        </h2>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-200 dark:divide-slate-800">
          {/* Dark Mode Toggle */}
          <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                {darkMode ? (
                  <Moon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" aria-hidden="true" />
                )}
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Dark mode
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between a crisp light workspace and a low-glare dark theme. Saved on this device.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {darkMode ? 'On' : 'Off'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                aria-label="Toggle dark mode"
                onClick={onToggleDarkMode}
                className={`relative inline-flex h-7 w-12 min-h-[44px] min-w-[48px] items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600`}
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    darkMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      darkMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Default Task Filter Preference */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Default task view
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose which tasks appear first when opening a list.
              </p>
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start sm:self-auto"
              role="group"
              aria-label="Default task filter"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'open', label: 'Open only' },
                ] as const
              ).map((option) => {
                const selected = defaultFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeDefaultFilter(option.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Session Sign Out */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Session
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your session stays signed in across refreshes until you log out.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void onLogout()}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 px-4 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
