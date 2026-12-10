import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AlertCircle, LogOut, Menu, RefreshCw, User as UserIcon } from 'lucide-react';
import { auth } from './lib/firebase';
import {
  addItem,
  clearCompletedItems,
  createList,
  deleteItem,
  deleteListWithItems,
  renameList,
  reorderItems,
  subscribeToItems,
  subscribeToLists,
  toggleItemDone,
  updateItem,
} from './lib/todoService';
import type { ItemFilter, TodoItem, TodoList } from './types/todo';
import { AuthScreen } from './components/AuthScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { ListWorkspace } from './components/ListWorkspace';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { Sidebar } from './components/Sidebar';
import { TeamPage } from './components/TeamPage';

const THEME_STORAGE_KEY = 'taskfolio-theme';
const DEFAULT_FILTER_STORAGE_KEY = 'taskfolio-default-filter';

function getInitialDarkMode(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function getInitialDefaultFilter(): ItemFilter {
  if (typeof window === 'undefined') return 'all';
  const saved = window.localStorage.getItem(DEFAULT_FILTER_STORAGE_KEY);
  return saved === 'open' ? 'open' : 'all';
}

function getListIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const id = params.get('list');
  return id ? id.trim() : null;
}

function hasProtectedUrlRequest(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(getListIdFromUrl()) || window.location.pathname !== '/';
}

function setListIdInUrl(listId: string | null): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.pathname = '/';
  if (listId) {
    url.searchParams.set('list', listId);
  } else {
    url.searchParams.delete('list');
  }
  window.history.replaceState({}, '', url.toString());
}

function formatSyncError(raw: string): string {
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (typeof parsed?.error === 'string' && parsed.error.trim()) {
      detail = parsed.error.trim();
    }
  } catch {
    // raw is already a plain message
  }

  const lower = detail.toLowerCase();
  if (
    lower.includes('offline') ||
    lower.includes('unavailable') ||
    lower.includes('network')
  ) {
    return 'Unable to reach Cloud Firestore. Check your connection and try again.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Cloud Firestore quota exceeded for this project. Upgrade the Firebase project plan or try again later.';
  }
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Permission denied while syncing your tasks. Please refresh or sign in again.';
  }
  if (lower.includes('failed-precondition')) {
    return 'Database query is not ready yet. Please try again in a moment.';
  }
  return detail || 'Something went wrong syncing your tasks. Please try again.';
}

function TaskfolioApp() {
  const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);
  const [defaultFilter, setDefaultFilter] = useState<ItemFilter>(getInitialDefaultFilter);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);
  const [workspaceView, setWorkspaceView] = useState<'lists' | 'profile'>('lists');

  const [lists, setLists] = useState<TodoList[]>([]);
  const [listsLoading, setListsLoading] = useState(false);
  const [selectedListId, setSelectedListId] = useState<string | null>(getListIdFromUrl);

  const [items, setItems] = useState<TodoItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [listToDelete, setListToDelete] = useState<TodoList | null>(null);
  const [deletingList, setDeletingList] = useState(false);
  const [deletingListId, setDeletingListId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncRetryTick, setSyncRetryTick] = useState(0);

  const initialProtectedRoute = useMemo(() => hasProtectedUrlRequest(), []);
  const [signedOutView, setSignedOutView] = useState<'landing' | 'team' | 'auth'>(() =>
    initialProtectedRoute ? 'auth' : 'landing'
  );
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('login');
  const [authNotice, setAuthNotice] = useState<string | null>(() =>
    initialProtectedRoute ? 'Please log in to view your lists.' : null
  );

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [darkMode]);

  const handleChangeDefaultFilter = useCallback((next: ItemFilter) => {
    setDefaultFilter(next);
    window.localStorage.setItem(DEFAULT_FILTER_STORAGE_KEY, next);
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setProfileDisplayName(firebaseUser?.displayName ?? null);
      setAuthReady(true);
      if (!firebaseUser) {
        setLists([]);
        setItems([]);
        setListsLoading(false);
        setItemsLoading(false);
        setSyncError(null);
        setListToDelete(null);
        setDeletingListId(null);
        setWorkspaceView('lists');
        if (hasProtectedUrlRequest()) {
          setListIdInUrl(null);
          setSelectedListId(null);
          setSignedOutView('auth');
          setAuthNotice((prev) => prev ?? 'Please log in to view your lists.');
        }
      } else {
        setSelectedListId(getListIdFromUrl());
      }
    });
    return unsubscribe;
  }, []);

  // Subscribe to user's own lists
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    setListsLoading(true);
    setSyncError(null);

    const unsubscribe = subscribeToLists(
      uid,
      (fetchedLists) => {
        setLists(fetchedLists);
        setListsLoading(false);
        setSyncError(null);
      },
      (err) => {
        setListsLoading(false);
        setSyncError(err.message);
      }
    );
    return unsubscribe;
  }, [authReady, uid, syncRetryTick]);

  // Resolve active list and URL synchronization
  const activeList = useMemo(() => {
    if (lists.length === 0) return null;
    if (selectedListId) {
      return lists.find((l) => l.id === selectedListId) ?? null;
    }
    return lists[0];
  }, [lists, selectedListId]);

  const requestedMissingListId = useMemo(() => {
    if (listsLoading) return null;
    if (!selectedListId) return null;
    const existsInUserLists = lists.some((l) => l.id === selectedListId);
    return existsInUserLists ? null : selectedListId;
  }, [lists, listsLoading, selectedListId]);

  useEffect(() => {
    if (!authReady || !uid || listsLoading) return;
    if (!selectedListId && lists.length > 0) {
      setSelectedListId(lists[0].id);
      setListIdInUrl(lists[0].id);
    } else if (lists.length === 0 && selectedListId) {
      setSelectedListId(null);
      setListIdInUrl(null);
    }
  }, [authReady, uid, lists, listsLoading, selectedListId]);

  // Subscribe to items in active list
  const activeListId = activeList?.id ?? null;
  useEffect(() => {
    if (!authReady || !uid || !activeListId) {
      setItems([]);
      setItemsLoading(false);
      return;
    }
    if (deletingListId === activeListId) {
      return;
    }
    setItemsLoading(true);
    const unsubscribe = subscribeToItems(
      uid,
      activeListId,
      (fetchedItems) => {
        setItems(fetchedItems);
        setItemsLoading(false);
        setSyncError(null);
      },
      (err) => {
        setItemsLoading(false);
        setSyncError(err.message);
      }
    );
    return unsubscribe;
  }, [authReady, uid, activeListId, deletingListId, syncRetryTick]);

  const activeListOpenCount = useMemo(() => {
    if (!activeListId || itemsLoading) return null;
    return items.filter((item) => !item.done).length;
  }, [activeListId, items, itemsLoading]);

  const handleSelectList = useCallback((listId: string) => {
    setSelectedListId(listId);
    setListIdInUrl(listId);
    setWorkspaceView('lists');
  }, []);

  const handleCreateList = useCallback(
    async (name: string) => {
      if (!uid) return;
      const newId = await createList(uid, name);
      setSelectedListId(newId);
      setListIdInUrl(newId);
      setWorkspaceView('lists');
    },
    [uid]
  );

  const handleRenameList = useCallback(async (listId: string, name: string) => {
    await renameList(listId, name);
  }, []);

  const handleConfirmDeleteList = useCallback(async () => {
    if (!uid || !listToDelete) return;
    const deletedId = listToDelete.id;
    setDeletingList(true);
    setDeletingListId(deletedId);
    try {
      await deleteListWithItems(uid, deletedId);
      const remaining = lists.filter((l) => l.id !== deletedId);
      const nextId = remaining[0]?.id ?? null;
      setSelectedListId(nextId);
      setListIdInUrl(nextId);
      setListToDelete(null);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to delete list.');
    } finally {
      setDeletingList(false);
      setDeletingListId(null);
    }
  }, [uid, listToDelete, lists]);

  const handleAddItem = useCallback(
    async (listId: string, text: string, dueDate?: string, order?: number) => {
      if (!uid) return;
      await addItem(uid, listId, text, dueDate, order);
    },
    [uid]
  );

  const handleRetrySync = useCallback(() => {
    setSyncError(null);
    setSyncRetryTick((prev) => prev + 1);
  }, []);

  const handleLogout = async () => {
    setListIdInUrl(null);
    setSelectedListId(null);
    setAuthInitialMode('login');
    setAuthNotice('You have been logged out.');
    setSignedOutView('auth');
    await signOut(auth);
  };

  const handleOpenAuthFromLanding = useCallback((mode: 'login' | 'signup') => {
    setAuthInitialMode(mode);
    setAuthNotice(null);
    setSignedOutView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenTeam = useCallback(() => {
    setSignedOutView('team');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateLanding = useCallback((sectionId?: string) => {
    setSignedOutView('landing');
    if (sectionId) {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-500 dark:text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-blue-600 animate-spin" />
          <p className="text-sm">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (signedOutView === 'landing') {
      return (
        <LandingPage
          onNavigateAuth={handleOpenAuthFromLanding}
          onNavigateTeam={handleOpenTeam}
        />
      );
    }

    if (signedOutView === 'team') {
      return (
        <TeamPage
          onNavigateLanding={handleNavigateLanding}
          onNavigateAuth={handleOpenAuthFromLanding}
        />
      );
    }

    return (
      <AuthScreen
        key={authInitialMode}
        initialMode={authInitialMode}
        notice={authNotice}
        onBackToLanding={() => {
          setAuthNotice(null);
          setListIdInUrl(null);
          setSignedOutView('landing');
        }}
      />
    );
  }

  const accountLabel = profileDisplayName || user.displayName || user.email || 'Account';

  return (
    <div className="h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <header className="h-16 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open lists menu"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceView('lists')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
          >
            Taskfolio
          </button>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setWorkspaceView((prev) => (prev === 'profile' ? 'lists' : 'profile'))
            }
            aria-current={workspaceView === 'profile' ? 'page' : undefined}
            aria-label={`Open profile and settings for ${accountLabel}`}
            title={user.email ?? accountLabel}
            className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              workspaceView === 'profile'
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline max-w-[180px] truncate">{accountLabel}</span>
            <span className="sm:hidden">Profile</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Log out
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          lists={lists}
          listsLoading={listsLoading}
          activeListId={activeList?.id ?? null}
          activeListOpenCount={activeListOpenCount}
          profileActive={workspaceView === 'profile'}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onSelectList={handleSelectList}
          onCreateList={handleCreateList}
          onOpenProfile={() => setWorkspaceView('profile')}
        />

        <main className="flex-1 overflow-y-auto">
          {workspaceView === 'profile' ? (
            <ProfileSettingsView
              user={user}
              lists={lists}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((prev) => !prev)}
              defaultFilter={defaultFilter}
              onChangeDefaultFilter={handleChangeDefaultFilter}
              onProfileUpdated={(nextName) => setProfileDisplayName(nextName || null)}
              onBackToLists={() => setWorkspaceView('lists')}
              onLogout={handleLogout}
            />
          ) : (
            <>
              {syncError && (
                <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-6">
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{formatSyncError(syncError)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRetrySync}
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-md border border-red-200 dark:border-red-800 bg-white dark:bg-red-950/60 hover:bg-red-100/70 dark:hover:bg-red-900/60 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-600"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Retry
                    </button>
                  </div>
                </div>
              )}

              <ListWorkspace
                lists={lists}
                listsLoading={listsLoading}
                activeList={activeList}
                requestedMissingListId={requestedMissingListId}
                items={items}
                itemsLoading={itemsLoading}
                defaultFilter={defaultFilter}
                onCreateList={handleCreateList}
                onRenameList={handleRenameList}
                onRequestDeleteList={(list) => setListToDelete(list)}
                onAddItem={handleAddItem}
                onUpdateItem={updateItem}
                onToggleItem={toggleItemDone}
                onDeleteItem={deleteItem}
                onReorderItems={reorderItems}
                onClearCompleted={clearCompletedItems}
                onSelectFirstList={() => {
                  if (lists[0]) {
                    handleSelectList(lists[0].id);
                  }
                }}
              />
            </>
          )}
        </main>
      </div>

      {/* Delete List Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(listToDelete)}
        title={listToDelete ? `Delete "${listToDelete.name}"?` : 'Delete list?'}
        description="This will permanently delete the list and all tasks inside it. This action cannot be undone."
        confirmLabel="Delete list"
        isLoading={deletingList}
        onConfirm={handleConfirmDeleteList}
        onCancel={() => {
          if (!deletingList) setListToDelete(null);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TaskfolioApp />
    </ErrorBoundary>
  );
}
