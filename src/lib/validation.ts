import {
  DUE_DATE_PATTERN,
  ITEM_TEXT_MAX_LENGTH,
  ITEM_TEXT_MIN_LENGTH,
  LIST_NAME_MAX_LENGTH,
  LIST_NAME_MIN_LENGTH,
  type TodoItem,
} from '../types/todo';

export function validateListName(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length < LIST_NAME_MIN_LENGTH) {
    throw new Error('Please enter a list name.');
  }
  if (trimmed.length > LIST_NAME_MAX_LENGTH) {
    throw new Error(`List name must be ${LIST_NAME_MAX_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

export function validateItemText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length < ITEM_TEXT_MIN_LENGTH) {
    throw new Error('Please enter a task description.');
  }
  if (trimmed.length > ITEM_TEXT_MAX_LENGTH) {
    throw new Error(`Task text must be ${ITEM_TEXT_MAX_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

export function validateDueDate(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (!DUE_DATE_PATTERN.test(trimmed)) {
    throw new Error('Due date must be formatted as YYYY-MM-DD.');
  }
  return trimmed;
}

export function sortOpenItems<T extends Pick<TodoItem, 'done' | 'order' | 'createdAt'>>(
  items: readonly T[]
): T[] {
  return items
    .filter((item) => !item.done)
    .sort((a, b) => {
      const aHasOrder = typeof a.order === 'number' && Number.isFinite(a.order);
      const bHasOrder = typeof b.order === 'number' && Number.isFinite(b.order);
      if (aHasOrder && bHasOrder && a.order !== b.order) {
        return (a.order as number) - (b.order as number);
      }
      if (aHasOrder !== bHasOrder) {
        return aHasOrder ? -1 : 1;
      }
      const aTime = a.createdAt?.toMillis() ?? Date.now();
      const bTime = b.createdAt?.toMillis() ?? Date.now();
      return bTime - aTime;
    });
}
