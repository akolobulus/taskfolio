import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { emptyStateLottie } from '../lib/lottieAnimations';
import { sortOpenItems } from '../lib/validation';
import { LottieVisual } from './LottieVisual';
import {
  ITEM_TEXT_MAX_LENGTH,
  LIST_NAME_MAX_LENGTH,
  type ItemFilter,
  type TodoItem,
  type TodoList,
} from '../types/todo';

interface ListWorkspaceProps {
  lists: TodoList[];
  listsLoading: boolean;
  activeList: TodoList | null;
  requestedMissingListId: string | null;
  items: TodoItem[];
  itemsLoading: boolean;
  defaultFilter?: ItemFilter;
  onCreateList: (name: string) => Promise<void>;
  onRenameList: (listId: string, name: string) => Promise<void>;
  onRequestDeleteList: (list: TodoList) => void;
  onAddItem: (listId: string, text: string, dueDate?: string, order?: number) => Promise<void>;
  onUpdateItem: (
    listId: string,
    itemId: string,
    updates: { text: string; dueDate?: string | null }
  ) => Promise<void>;
  onToggleItem: (listId: string, itemId: string, nextDone: boolean) => Promise<void>;
  onDeleteItem: (listId: string, itemId: string, wasOpen: boolean) => Promise<void>;
  onReorderItems: (
    listId: string,
    updates: Array<{ itemId: string; order: number }>
  ) => Promise<void>;
  onClearCompleted: (listId: string, completedIds: string[]) => Promise<void>;
  onSelectFirstList: () => void;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDueDate(isoDate: string): string {
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(year !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  });
}

export function ListWorkspace({
  lists,
  listsLoading,
  activeList,
  requestedMissingListId,
  items,
  itemsLoading,
  defaultFilter = 'all',
  onCreateList,
  onRenameList,
  onRequestDeleteList,
  onAddItem,
  onUpdateItem,
  onToggleItem,
  onDeleteItem,
  onReorderItems,
  onClearCompleted,
  onSelectFirstList,
}: ListWorkspaceProps) {
  // First-list onboarding state
  const [firstListName, setFirstListName] = useState('');
  const [firstListError, setFirstListError] = useState<string | null>(null);
  const [creatingFirstList, setCreatingFirstList] = useState(false);

  // List rename state
  const [renamingList, setRenamingList] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [savingRename, setSavingRename] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Add item state
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [addingTask, setAddingTask] = useState(false);
  const addInputRef = useRef<HTMLInputElement>(null);

  // Filter state
  const [filter, setFilter] = useState<ItemFilter>(defaultFilter);

  // Inline item edit state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemText, setEditItemText] = useState('');
  const [editItemDueDate, setEditItemDueDate] = useState('');
  const [editItemError, setEditItemError] = useState<string | null>(null);
  const [savingItemEdit, setSavingItemEdit] = useState(false);
  const editItemInputRef = useRef<HTMLInputElement>(null);

  // Drag & keyboard reorder state
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<{
    targetId: string;
    position: 'above' | 'below';
  } | null>(null);
  const [reordering, setReordering] = useState(false);

  // Action error banner
  const [actionError, setActionError] = useState<string | null>(null);
  const [clearingCompleted, setClearingCompleted] = useState(false);

  const todayIso = getTodayIsoDate();

  // Reset transient editing states when switching active list
  useEffect(() => {
    setRenamingList(false);
    setRenameError(null);
    setEditingItemId(null);
    setEditItemError(null);
    setAddError(null);
    setActionError(null);
    setDraggedItemId(null);
    setDropIndicator(null);
    setFilter(defaultFilter);
  }, [activeList?.id, defaultFilter]);

  useEffect(() => {
    if (renamingList) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [renamingList]);

  useEffect(() => {
    if (editingItemId) {
      editItemInputRef.current?.focus();
    }
  }, [editingItemId]);

  const sortedOpenItems = useMemo(() => sortOpenItems(items), [items]);

  const sortedDoneItems = useMemo(() => {
    return items
      .filter((item) => item.done)
      .sort((a, b) => {
        const aTime = a.updatedAt?.toMillis() ?? Date.now();
        const bTime = b.updatedAt?.toMillis() ?? Date.now();
        return bTime - aTime;
      });
  }, [items]);

  const openCount = sortedOpenItems.length;
  const doneCount = sortedDoneItems.length;

  const handleCreateFirstList = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = firstListName.trim();
    if (!trimmed) {
      setFirstListError('Please enter a list name.');
      return;
    }
    setFirstListError(null);
    setCreatingFirstList(true);
    try {
      await onCreateList(trimmed);
      setFirstListName('');
    } catch (err) {
      setFirstListError(err instanceof Error ? err.message : 'Could not create list.');
    } finally {
      setCreatingFirstList(false);
    }
  };

  const startRenaming = () => {
    if (!activeList) return;
    setRenameValue(activeList.name);
    setRenameError(null);
    setRenamingList(true);
  };

  const handleRenameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeList) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError('List name cannot be empty.');
      return;
    }
    if (trimmed === activeList.name) {
      setRenamingList(false);
      return;
    }

    setRenameError(null);
    setSavingRename(true);
    try {
      await onRenameList(activeList.id, trimmed);
      setRenamingList(false);
    } catch (err) {
      setRenameError(err instanceof Error ? err.message : 'Could not rename list.');
    } finally {
      setSavingRename(false);
    }
  };

  const handleAddItemSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeList) return;
    const trimmed = newTaskText.trim();
    if (!trimmed) {
      setAddError('Please enter a task description.');
      return;
    }
    setAddError(null);
    setActionError(null);
    setAddingTask(true);
    try {
      const existingOrders = sortedOpenItems
        .map((item) => item.order)
        .filter((val): val is number => typeof val === 'number' && Number.isFinite(val));
      const nextOrder = existingOrders.length > 0 ? Math.min(...existingOrders) - 1000 : 0;
      await onAddItem(activeList.id, trimmed, newTaskDueDate || undefined, nextOrder);
      setNewTaskText('');
      setNewTaskDueDate('');
      addInputRef.current?.focus();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Could not add task.');
    } finally {
      setAddingTask(false);
    }
  };

  const startEditingItem = (item: TodoItem) => {
    setEditingItemId(item.id);
    setEditItemText(item.text);
    setEditItemDueDate(item.dueDate ?? '');
    setEditItemError(null);
  };

  const cancelEditingItem = () => {
    setEditingItemId(null);
    setEditItemText('');
    setEditItemDueDate('');
    setEditItemError(null);
  };

  const handleSaveItemEdit = async (e: FormEvent, item: TodoItem) => {
    e.preventDefault();
    if (!activeList) return;
    const trimmed = editItemText.trim();
    if (!trimmed) {
      setEditItemError('Task text cannot be empty.');
      return;
    }
    setEditItemError(null);
    setActionError(null);
    setSavingItemEdit(true);
    try {
      await onUpdateItem(activeList.id, item.id, {
        text: trimmed,
        dueDate: editItemDueDate || null,
      });
      setEditingItemId(null);
    } catch (err) {
      setEditItemError(err instanceof Error ? err.message : 'Could not update task.');
    } finally {
      setSavingItemEdit(false);
    }
  };

  const handleToggle = async (item: TodoItem) => {
    if (!activeList) return;
    setActionError(null);
    try {
      await onToggleItem(activeList.id, item.id, !item.done);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update task status.');
    }
  };

  const handleDelete = async (item: TodoItem) => {
    if (!activeList) return;
    setActionError(null);
    try {
      await onDeleteItem(activeList.id, item.id, !item.done);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete task.');
    }
  };

  const handleClearCompletedClick = async () => {
    if (!activeList || sortedDoneItems.length === 0) return;
    setActionError(null);
    setClearingCompleted(true);
    try {
      await onClearCompleted(
        activeList.id,
        sortedDoneItems.map((i) => i.id)
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not clear completed tasks.');
    } finally {
      setClearingCompleted(false);
    }
  };

  const canReorderOpenItems =
    filter !== 'done' && sortedOpenItems.length > 1 && editingItemId === null && !reordering;

  const commitOpenOrder = async (reorderedOpen: TodoItem[]) => {
    if (!activeList) return;
    const updates = reorderedOpen
      .map((item, idx) => ({ itemId: item.id, order: idx * 1000, prev: item.order }))
      .filter((entry) => entry.prev !== entry.order)
      .map(({ itemId, order }) => ({ itemId, order }));

    if (updates.length === 0) return;
    setActionError(null);
    setReordering(true);
    try {
      await onReorderItems(activeList.id, updates);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not reorder tasks.');
    } finally {
      setReordering(false);
    }
  };

  const handleMoveItemOffset = async (itemId: string, delta: -1 | 1) => {
    if (!canReorderOpenItems) return;
    const idx = sortedOpenItems.findIndex((i) => i.id === itemId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= sortedOpenItems.length) return;
    const next = [...sortedOpenItems];
    const [moved] = next.splice(idx, 1);
    next.splice(nextIdx, 0, moved);
    await commitOpenOrder(next);
  };

  const handleDragStart = (e: DragEvent<HTMLLIElement>, itemId: string) => {
    if (!canReorderOpenItems) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', itemId);
    setDraggedItemId(itemId);
    setDropIndicator(null);
  };

  const handleDragOver = (e: DragEvent<HTMLLIElement>, targetId: string) => {
    if (!canReorderOpenItems || !draggedItemId || draggedItemId === targetId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const position: 'above' | 'below' = e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
    setDropIndicator((prev) =>
      prev && prev.targetId === targetId && prev.position === position
        ? prev
        : { targetId, position }
    );
  };

  const handleDrop = async (e: DragEvent<HTMLLIElement>, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedItemId || e.dataTransfer.getData('text/plain');
    const position = dropIndicator?.targetId === targetId ? dropIndicator.position : 'above';
    setDraggedItemId(null);
    setDropIndicator(null);

    if (!canReorderOpenItems || !sourceId || sourceId === targetId) return;
    const fromIdx = sortedOpenItems.findIndex((i) => i.id === sourceId);
    if (fromIdx < 0) return;

    const next = [...sortedOpenItems];
    const [moved] = next.splice(fromIdx, 1);
    let insertIdx = next.findIndex((i) => i.id === targetId);
    if (insertIdx < 0) return;
    if (position === 'below') {
      insertIdx += 1;
    }
    next.splice(insertIdx, 0, moved);
    await commitOpenOrder(next);
  };

  const handleDragEnd = () => {
    setDraggedItemId(null);
    setDropIndicator(null);
  };

  const handleDragHandleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, itemId: string) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      void handleMoveItemOffset(itemId, -1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      void handleMoveItemOffset(itemId, 1);
    }
  };

  // Loading lists initially
  if (listsLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 space-y-6" aria-label="Loading workspace">
        <div className="h-9 w-56 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-12 w-full rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="space-y-3 pt-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-14 w-full rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  // Missing / unauthorized list ID from manual URL edit
  if (requestedMissingListId && !activeList) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-16 text-center">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8">
          <AlertCircle className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500 mb-3" aria-hidden="true" />
          <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            List not found
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            This list does not exist or belongs to another account.
          </p>
          {lists.length > 0 && (
            <button
              type="button"
              onClick={onSelectFirstList}
              className="mt-5 min-h-[44px] inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap"
            >
              Go to my lists
            </button>
          )}
        </div>
      </div>
    );
  }

  // Empty state when user has 0 lists
  if (!activeList) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8">
          <div className="w-40 h-28 rounded-lg bg-[#F4F5F7] dark:bg-[#0B0F19] border border-slate-200/80 dark:border-slate-800 mb-5 overflow-hidden">
            <LottieVisual
              animationData={emptyStateLottie}
              label="Checklist illustration showing where your first list tasks will appear"
              className="w-full h-full"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Create your first list
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Lists group related tasks together—like Work, Groceries, or Weekend Errands.
          </p>

          <form onSubmit={handleCreateFirstList} className="mt-6 space-y-3" noValidate>
            <div>
              <label htmlFor="first-list-name" className="sr-only">
                List name
              </label>
              <input
                id="first-list-name"
                type="text"
                maxLength={LIST_NAME_MAX_LENGTH}
                value={firstListName}
                onChange={(e) => {
                  setFirstListName(e.target.value);
                  if (firstListError) setFirstListError(null);
                }}
                placeholder="e.g. Today's Tasks"
                className="w-full min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
              {firstListError && (
                <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                  {firstListError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={creatingFirstList}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {creatingFirstList ? 'Creating list...' : 'Create list'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const showOpenSection = filter === 'all' || filter === 'open';
  const showDoneSection = filter === 'all' || filter === 'done';
  const visibleItemsCount =
    (showOpenSection ? sortedOpenItems.length : 0) +
    (showDoneSection ? sortedDoneItems.length : 0);

  const renderTaskRow = (item: TodoItem) => {
    const isEditing = editingItemId === item.id;
    const isOverdue = Boolean(item.dueDate && !item.done && item.dueDate < todayIso);
    const isReorderable = !item.done && canReorderOpenItems;
    const isDragging = draggedItemId === item.id;
    const showDropAbove =
      isReorderable && dropIndicator?.targetId === item.id && dropIndicator.position === 'above';
    const showDropBelow =
      isReorderable && dropIndicator?.targetId === item.id && dropIndicator.position === 'below';

    if (isEditing) {
      return (
        <li
          key={item.id}
          className="px-4 py-3.5 bg-slate-50 dark:bg-slate-900/60"
        >
          <form onSubmit={(e) => handleSaveItemEdit(e, item)} className="space-y-2.5" noValidate>
            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor={`edit-task-${item.id}`} className="sr-only">
                Edit task text
              </label>
              <input
                ref={editItemInputRef}
                id={`edit-task-${item.id}`}
                type="text"
                maxLength={ITEM_TEXT_MAX_LENGTH}
                value={editItemText}
                onChange={(e) => {
                  setEditItemText(e.target.value);
                  if (editItemError) setEditItemError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') cancelEditingItem();
                }}
                className="flex-1 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
              <div className="flex items-center gap-2">
                <label htmlFor={`edit-due-${item.id}`} className="sr-only">
                  Due date
                </label>
                <input
                  id={`edit-due-${item.id}`}
                  type="date"
                  value={editItemDueDate}
                  onChange={(e) => setEditItemDueDate(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {editItemDueDate && (
                  <button
                    type="button"
                    onClick={() => setEditItemDueDate('')}
                    aria-label="Clear due date"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            {editItemError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {editItemError}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingItemEdit}
                className="min-h-[36px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3.5 py-1.5 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {savingItemEdit ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={cancelEditingItem}
                disabled={savingItemEdit}
                className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium px-3.5 py-1.5 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </form>
        </li>
      );
    }

    return (
      <li
        key={item.id}
        draggable={isReorderable}
        onDragStart={(e) => handleDragStart(e, item.id)}
        onDragOver={(e) => handleDragOver(e, item.id)}
        onDrop={(e) => void handleDrop(e, item.id)}
        onDragEnd={handleDragEnd}
        className={`group relative px-3 sm:px-4 py-2.5 flex items-start justify-between gap-2 sm:gap-3 transition-colors ${
          item.done
            ? 'bg-slate-50/60 dark:bg-slate-900/30'
            : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
        } ${isDragging ? 'opacity-50' : ''} ${
          showDropAbove ? 'border-t-2 border-t-blue-600' : ''
        } ${showDropBelow ? 'border-b-2 border-b-blue-600' : ''}`}
      >
        <div className="flex items-start gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          {!item.done && sortedOpenItems.length > 1 && (
            <button
              type="button"
              onKeyDown={(e) => handleDragHandleKeyDown(e, item.id)}
              aria-label={`Reorder "${item.text}". Drag or press Arrow Up or Arrow Down to move.`}
              title="Drag to reorder, or use Arrow Up / Arrow Down"
              className="min-h-[44px] min-w-[32px] sm:min-h-[40px] sm:min-w-[28px] -ml-1 -my-1 flex items-center justify-center rounded-md text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400 cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:text-slate-600 dark:focus-visible:text-slate-300 shrink-0"
            >
              <GripVertical className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
            onClick={() => handleToggle(item)}
            className={`min-h-[44px] min-w-[44px] ${
              !item.done && sortedOpenItems.length > 1 ? '' : '-ml-1.5'
            } -my-1 flex items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600 shrink-0`}
          >
            <span
              className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                item.done
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover:border-blue-500'
              }`}
            >
              {item.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
            </span>
          </button>

          <div className="min-w-0 flex-1 pt-1.5">
            <p
              onDoubleClick={() => startEditingItem(item)}
              className={`text-sm leading-relaxed break-words ${
                item.done
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              {item.text}
            </p>
            {item.dueDate && (
              <div
                className={`mt-1 flex items-center gap-1.5 text-xs tabular-nums ${
                  isOverdue
                    ? 'text-red-600 dark:text-red-400 font-medium'
                    : item.done
                      ? 'text-slate-400 dark:text-slate-500'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {isOverdue ? (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isOverdue ? `Overdue · ${formatDueDate(item.dueDate)}` : `Due ${formatDueDate(item.dueDate)}`}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pt-0.5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => startEditingItem(item)}
            aria-label={`Edit "${item.text}"`}
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(item)}
            aria-label={`Delete "${item.text}"`}
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      {/* List Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          {renamingList ? (
            <form onSubmit={handleRenameSubmit} className="space-y-2" noValidate>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="rename-list-input" className="sr-only">
                  Rename list
                </label>
                <input
                  ref={renameInputRef}
                  id="rename-list-input"
                  type="text"
                  maxLength={LIST_NAME_MAX_LENGTH}
                  value={renameValue}
                  onChange={(e) => {
                    setRenameValue(e.target.value);
                    if (renameError) setRenameError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setRenamingList(false);
                      setRenameError(null);
                    }
                  }}
                  className="flex-1 min-w-[200px] min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-display text-lg font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={savingRename}
                  className="min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
                >
                  {savingRename ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenamingList(false);
                    setRenameError(null);
                  }}
                  disabled={savingRename}
                  className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
              {renameError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {renameError}
                </p>
              )}
            </form>
          ) : (
            <>
              <h1
                onDoubleClick={startRenaming}
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 break-words"
              >
                {activeList.name}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                {openCount} open · {doneCount} completed
              </p>
            </>
          )}
        </div>

        {!renamingList && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={startRenaming}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Rename
            </button>
            <button
              type="button"
              onClick={() => onRequestDeleteList(activeList)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 px-3 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete list
            </button>
          </div>
        )}
      </div>

      {/* Global action error */}
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Add Item Bar */}
      <form onSubmit={handleAddItemSubmit} className="space-y-2" noValidate>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <label htmlFor="add-task-input" className="sr-only">
            Add a task
          </label>
          <input
            ref={addInputRef}
            id="add-task-input"
            type="text"
            maxLength={ITEM_TEXT_MAX_LENGTH}
            value={newTaskText}
            onChange={(e) => {
              setNewTaskText(e.target.value);
              if (addError) setAddError(null);
            }}
            placeholder="Add a task..."
            className="flex-1 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
          <div className="flex items-center gap-2">
            <label htmlFor="add-task-due" className="sr-only">
              Due date (optional)
            </label>
            <input
              id="add-task-due"
              type="date"
              value={newTaskDueDate}
              onChange={(e) => setNewTaskDueDate(e.target.value)}
              aria-label="Due date (optional)"
              className="min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-2 text-xs text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={addingTask}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {addingTask ? 'Adding...' : 'Add'}
            </button>
          </div>
        </div>
        {addError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {addError}
          </p>
        )}
      </form>

      {/* Filter & Clear Completed Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
          role="tablist"
          aria-label="Filter tasks"
        >
          {(
            [
              { id: 'all', label: 'All', count: items.length },
              { id: 'open', label: 'Open', count: openCount },
              { id: 'done', label: 'Done', count: doneCount },
            ] as const
          ).map((tab) => {
            const selected = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  selected
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {doneCount > 0 && (
          <button
            type="button"
            onClick={handleClearCompletedClick}
            disabled={clearingCompleted}
            className="min-h-[36px] text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {clearingCompleted ? 'Clearing...' : 'Clear completed'}
          </button>
        )}
      </div>

      {/* Tasks List Container */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        {itemsLoading ? (
          <div className="p-4 space-y-3" aria-label="Loading tasks">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <div className="w-36 h-24 mx-auto rounded-lg bg-[#F4F5F7] dark:bg-[#0B0F19] border border-slate-200/80 dark:border-slate-800 mb-4 overflow-hidden">
              <LottieVisual
                animationData={emptyStateLottie}
                label="Illustration prompting you to add your first task to this list"
                className="w-full h-full"
              />
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No tasks in this list yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add your first task using the field above.
            </p>
          </div>
        ) : visibleItemsCount === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {filter === 'open' ? 'No open tasks remaining.' : 'No completed tasks yet.'}
            </p>
          </div>
        ) : (
          <div>
            {showOpenSection && sortedOpenItems.length > 0 && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80" aria-label="Open tasks">
                {sortedOpenItems.map(renderTaskRow)}
              </ul>
            )}

            {showDoneSection && sortedDoneItems.length > 0 && (
              <div>
                {filter === 'all' && sortedOpenItems.length > 0 && (
                  <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      Completed ({doneCount})
                    </span>
                  </div>
                )}
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80" aria-label="Completed tasks">
                  {sortedDoneItems.map(renderTaskRow)}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
