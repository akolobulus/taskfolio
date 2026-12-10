import {
  collection,
  deleteField,
  doc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  validateDueDate,
  validateItemText,
  validateListName,
} from './validation';
import {
  ID_PATTERN,
  type TodoItem,
  type TodoList,
} from '../types/todo';

export { validateDueDate, validateItemText, validateListName };

export function subscribeToLists(
  uid: string,
  onData: (lists: TodoList[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'lists';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const lists: TodoList[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: String(data.name ?? ''),
          ownerId: String(data.ownerId ?? ''),
          openCount: typeof data.openCount === 'number' ? data.openCount : 0,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      lists.sort((a, b) => {
        const aTime = a.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        const bTime = b.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
      onData(lists);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToItems(
  uid: string,
  listId: string,
  onData: (items: TodoItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!ID_PATTERN.test(listId)) {
    onError(new Error('Invalid list identifier.'));
    return () => {};
  }
  const path = `lists/${listId}/items`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: TodoItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          text: String(data.text ?? ''),
          done: Boolean(data.done),
          dueDate: typeof data.dueDate === 'string' ? data.dueDate : undefined,
          order:
            typeof data.order === 'number' && Number.isFinite(data.order)
              ? data.order
              : undefined,
          listId: String(data.listId ?? listId),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createList(uid: string, rawName: string): Promise<string> {
  const name = validateListName(rawName);
  const listsRef = collection(db, 'lists');
  const newListRef = doc(listsRef);
  const path = `lists/${newListRef.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(newListRef, {
      name,
      ownerId: uid,
      openCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newListRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameList(listId: string, rawName: string): Promise<void> {
  if (!ID_PATTERN.test(listId)) {
    throw new Error('Invalid list identifier.');
  }
  const name = validateListName(rawName);
  const listRef = doc(db, 'lists', listId);
  const path = `lists/${listId}`;
  try {
    const batch = writeBatch(db);
    batch.update(listRef, {
      name,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListWithItems(uid: string, listId: string): Promise<void> {
  if (!ID_PATTERN.test(listId)) {
    throw new Error('Invalid list identifier.');
  }
  const itemsPath = `lists/${listId}/items`;
  try {
    const itemsQuery = query(collection(db, itemsPath), where('ownerId', '==', uid), limit(500));
    const snapshot = await getDocs(itemsQuery);
    const docs = snapshot.docs;

    const CHUNK_SIZE = 400;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const chunk = docs.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const itemDoc of chunk) {
        batch.delete(itemDoc.ref);
      }
      if (i + CHUNK_SIZE >= docs.length) {
        batch.delete(doc(db, 'lists', listId));
      }
      await batch.commit();
    }

    if (docs.length === 0) {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'lists', listId));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `lists/${listId}`);
  }
}

export async function addItem(
  uid: string,
  listId: string,
  rawText: string,
  rawDueDate?: string,
  order?: number
): Promise<string> {
  if (!ID_PATTERN.test(listId)) {
    throw new Error('Invalid list identifier.');
  }
  const text = validateItemText(rawText);
  const dueDate = validateDueDate(rawDueDate);
  const itemsRef = collection(db, 'lists', listId, 'items');
  const newItemRef = doc(itemsRef);
  const listRef = doc(db, 'lists', listId);
  const path = `lists/${listId}/items/${newItemRef.id}`;

  try {
    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      text,
      done: false,
      listId,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (dueDate) {
      payload.dueDate = dueDate;
    }
    if (typeof order === 'number' && Number.isFinite(order)) {
      payload.order = order;
    }
    batch.set(newItemRef, payload);
    batch.update(listRef, {
      openCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newItemRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateItem(
  listId: string,
  itemId: string,
  updates: { text: string; dueDate?: string | null }
): Promise<void> {
  if (!ID_PATTERN.test(listId) || !ID_PATTERN.test(itemId)) {
    throw new Error('Invalid identifier.');
  }
  const text = validateItemText(updates.text);
  const dueDate = validateDueDate(updates.dueDate);
  const itemRef = doc(db, 'lists', listId, 'items', itemId);
  const path = `lists/${listId}/items/${itemId}`;

  try {
    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      text,
      updatedAt: serverTimestamp(),
      dueDate: dueDate ? dueDate : deleteField(),
    };
    batch.update(itemRef, payload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleItemDone(
  listId: string,
  itemId: string,
  nextDone: boolean
): Promise<void> {
  if (!ID_PATTERN.test(listId) || !ID_PATTERN.test(itemId)) {
    throw new Error('Invalid identifier.');
  }
  const itemRef = doc(db, 'lists', listId, 'items', itemId);
  const listRef = doc(db, 'lists', listId);
  const path = `lists/${listId}/items/${itemId}`;

  try {
    const batch = writeBatch(db);
    batch.update(itemRef, {
      done: nextDone,
      updatedAt: serverTimestamp(),
    });
    batch.update(listRef, {
      openCount: increment(nextDone ? -1 : 1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItem(
  listId: string,
  itemId: string,
  wasOpen: boolean
): Promise<void> {
  if (!ID_PATTERN.test(listId) || !ID_PATTERN.test(itemId)) {
    throw new Error('Invalid identifier.');
  }
  const itemRef = doc(db, 'lists', listId, 'items', itemId);
  const listRef = doc(db, 'lists', listId);
  const path = `lists/${listId}/items/${itemId}`;

  try {
    const batch = writeBatch(db);
    batch.delete(itemRef);
    if (wasOpen) {
      batch.update(listRef, {
        openCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reorderItems(
  listId: string,
  updates: Array<{ itemId: string; order: number }>
): Promise<void> {
  if (!ID_PATTERN.test(listId)) {
    throw new Error('Invalid list identifier.');
  }
  const validUpdates = updates.filter(
    (u) => ID_PATTERN.test(u.itemId) && typeof u.order === 'number' && Number.isFinite(u.order)
  );
  if (validUpdates.length === 0) return;

  const path = `lists/${listId}/items`;
  try {
    const CHUNK_SIZE = 400;
    for (let i = 0; i < validUpdates.length; i += CHUNK_SIZE) {
      const chunk = validUpdates.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const { itemId, order } of chunk) {
        batch.update(doc(db, 'lists', listId, 'items', itemId), {
          order,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function clearCompletedItems(
  listId: string,
  completedItemIds: string[]
): Promise<void> {
  if (!ID_PATTERN.test(listId)) {
    throw new Error('Invalid list identifier.');
  }
  if (completedItemIds.length === 0) return;

  const path = `lists/${listId}/items`;
  try {
    const CHUNK_SIZE = 400;
    for (let i = 0; i < completedItemIds.length; i += CHUNK_SIZE) {
      const chunk = completedItemIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const itemId of chunk) {
        if (ID_PATTERN.test(itemId)) {
          batch.delete(doc(db, 'lists', listId, 'items', itemId));
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
