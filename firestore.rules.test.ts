/**
 * Security Specification Assertions for Firestore Rules (/lists/{listId} and /lists/{listId}/items/{itemId}).
 * Documents the 12 adversarial payloads from security_spec.md that must evaluate to PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated List Scrape',
    operation: 'list',
    path: 'lists',
    actorUid: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User List Read',
    operation: 'get',
    path: 'lists/listOwnedByUserA',
    actorUid: 'userB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User List Query',
    operation: 'list',
    path: 'lists',
    actorUid: 'userB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: 'lists/listSpoof',
    actorUid: 'userB',
    payload: {
      name: 'Spoofed',
      ownerId: 'userA',
      openCount: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on List',
    operation: 'create',
    path: 'lists/listShadow',
    actorUid: 'userA',
    payload: {
      name: 'Work',
      ownerId: 'userA',
      openCount: 0,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Negative openCount',
    operation: 'update',
    path: 'lists/listOwnedByUserA',
    actorUid: 'userA',
    payload: {
      openCount: -1,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Owner Hijack on Update',
    operation: 'update',
    path: 'lists/listOwnedByUserA',
    actorUid: 'userA',
    payload: {
      ownerId: 'userB',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphan Item Create',
    operation: 'create',
    path: 'lists/nonexistentList/items/item1',
    actorUid: 'userA',
    payload: {
      text: 'Orphan task',
      done: false,
      listId: 'nonexistentList',
      ownerId: 'userA',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Cross-User Item Inject',
    operation: 'create',
    path: 'lists/listOwnedByUserA/items/itemInjected',
    actorUid: 'userB',
    payload: {
      text: 'Malicious item',
      done: false,
      listId: 'listOwnedByUserA',
      ownerId: 'userB',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Mismatched listId Field',
    operation: 'create',
    path: 'lists/listOwnedByUserA/items/itemMismatch',
    actorUid: 'userA',
    payload: {
      text: 'Valid text',
      done: false,
      listId: 'otherListId',
      ownerId: 'userA',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized Text Poisoning',
    operation: 'create',
    path: 'lists/listOwnedByUserA/items/itemTooLong',
    actorUid: 'userA',
    payload: {
      text: 'x'.repeat(501),
      done: false,
      listId: 'listOwnedByUserA',
      ownerId: 'userA',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client-Forged Timestamp',
    operation: 'create',
    path: 'lists/listForgedTime',
    actorUid: 'userA',
    payload: {
      name: 'Backdated',
      ownerId: 'userA',
      openCount: 0,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
];
