import type { Timestamp } from 'firebase/firestore';

// Validation constants synchronized with firebase-blueprint.json
export const LIST_NAME_MIN_LENGTH = 1;
export const LIST_NAME_MAX_LENGTH = 100;
export const ITEM_TEXT_MIN_LENGTH = 1;
export const ITEM_TEXT_MAX_LENGTH = 500;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DUE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface TodoList {
  id: string;
  name: string;
  ownerId: string;
  openCount: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  dueDate?: string;
  order?: number;
  listId: string;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ItemFilter = 'all' | 'open' | 'done';
