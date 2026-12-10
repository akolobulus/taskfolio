import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FolderPlus, ListTodo, Plus, Settings, X } from 'lucide-react';
import { LIST_NAME_MAX_LENGTH, type TodoList } from '../types/todo';

interface SidebarProps {
  lists: TodoList[];
  listsLoading: boolean;
  activeListId: string | null;
  activeListOpenCount: number | null;
  profileActive?: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectList: (listId: string) => void;
  onCreateList: (name: string) => Promise<void>;
  onOpenProfile: () => void;
}

export function Sidebar({
  lists,
  listsLoading,
  activeListId,
  activeListOpenCount,
  profileActive = false,
  mobileOpen,
  onCloseMobile,
  onSelectList,
  onCreateList,
  onOpenProfile,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (creating) {
      inputRef.current?.focus();
    }
  }, [creating]);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) {
      setCreateError('Please enter a list name.');
      return;
    }
    if (trimmed.length > LIST_NAME_MAX_LENGTH) {
      setCreateError(`List name must be ${LIST_NAME_MAX_LENGTH} characters or fewer.`);
      return;
    }

    setCreateError(null);
    setSubmitting(true);
    try {
      await onCreateList(trimmed);
      setNewListName('');
      setCreating(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create list.');
    } finally {
      setSubmitting(false);
    }
  };

  const cancelCreate = () => {
    setCreating(false);
    setNewListName('');
    setCreateError(null);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#F4F5F7] dark:bg-[#0F1523] border-r border-slate-200 dark:border-slate-800">
      <div className="px-4 pt-5 pb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
          Your lists
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New list
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close lists menu"
            className="lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {creating && (
        <form onSubmit={handleCreateSubmit} className="px-4 pb-3 space-y-2" noValidate>
          <label htmlFor="sidebar-new-list" className="sr-only">
            New list name
          </label>
          <input
            ref={inputRef}
            id="sidebar-new-list"
            type="text"
            maxLength={LIST_NAME_MAX_LENGTH}
            value={newListName}
            onChange={(e) => {
              setNewListName(e.target.value);
              if (createError) setCreateError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') cancelCreate();
            }}
            placeholder="e.g. Groceries, Work"
            className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
          {createError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {createError}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 min-h-[36px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create'}
            </button>
            <button
              type="button"
              onClick={cancelCreate}
              disabled={submitting}
              className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium px-3 py-1.5 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <nav aria-label="To-do lists" className="flex-1 overflow-y-auto px-3 pb-6 space-y-1">
        {listsLoading ? (
          <div className="space-y-2 px-1 pt-1" aria-label="Loading lists">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-11 rounded-lg bg-slate-200/70 dark:bg-slate-800/70 animate-pulse"
              />
            ))}
          </div>
        ) : lists.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <FolderPlus
              className="w-6 h-6 mx-auto text-slate-400 dark:text-slate-500 mb-2"
              aria-hidden="true"
            />
            <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
              No lists yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Create a list to start adding tasks.
            </p>
          </div>
        ) : (
          lists.map((list) => {
            const isActive = !profileActive && list.id === activeListId;
            const openCount =
              list.id === activeListId && activeListOpenCount !== null
                ? activeListOpenCount
                : list.openCount;

            return (
              <button
                key={list.id}
                type="button"
                onClick={() => {
                  onSelectList(list.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'bg-white dark:bg-[#1A2234] text-slate-900 dark:text-white font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700/80'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 font-medium border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ListTodo
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{list.name}</span>
                </span>
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                  title={`${openCount} open ${openCount === 1 ? 'item' : 'items'}`}
                >
                  {openCount}
                </span>
              </button>
            );
          })
        )}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            onOpenProfile();
            onCloseMobile();
          }}
          aria-current={profileActive ? 'page' : undefined}
          className={`w-full min-h-[44px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
            profileActive
              ? 'bg-white dark:bg-[#1A2234] text-slate-900 dark:text-white font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700/80'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 font-medium border border-transparent'
          }`}
        >
          <Settings
            className={`w-4 h-4 shrink-0 ${
              profileActive
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
            aria-hidden="true"
          />
          <span className="truncate">Profile &amp; Settings</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 h-full">{sidebarContent}</aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
