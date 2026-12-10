# Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every `TodoList` (`/lists/{listId}`) and `TodoItem` (`/lists/{listId}/items/{itemId}`) belongs to a single authenticated user identified by `ownerId == request.auth.uid`.
2. **Signed-Out Isolation**: Unauthenticated visitors (`request.auth == null`) cannot read, list, create, update, or delete any document.
3. **Cross-User Isolation**: User A can never `get`, `list`, `create`, `update`, or `delete` User B's lists or items, even by crafting direct REST/SDK queries or editing URLs.
4. **Master Gate Integrity**: Operations on `/lists/{listId}/items/{itemId}` validate both `ownerId == request.auth.uid` and that the parent list `/lists/{listId}` exists and is owned by `request.auth.uid`.
5. **Immutable Identity & Timestamps**: `ownerId`, `listId`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create and update) must equal `request.time`.
6. **Strict Schema & Bounds**: Unknown shadow fields are rejected (`hasOnly`), `name` is 1..100 chars, `text` is 1..500 chars, `openCount` is a non-negative integer, `dueDate` (when present) matches `^\d{4}-\d{2}-\d{2}$`, `order` (when present) is a number, and document IDs match `^[a-zA-Z0-9_\-]+$` up to 128 chars.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated List Scrape**: Signed-out `getDocs('/lists')` -> `PERMISSION_DENIED`.
2. **Cross-User List Read**: User B calls `getDoc('/lists/listA')` owned by User A -> `PERMISSION_DENIED`.
3. **Cross-User List Query**: User B calls `getDocs('/lists')` without matching `where('ownerId', '==', uidB)` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User B creates `/lists/listFake` with `ownerId: uidA` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on List**: User A creates `/lists/list1` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Negative openCount**: User A updates `/lists/list1` with `openCount: -1` -> `PERMISSION_DENIED`.
7. **Owner Hijack on Update**: User A updates `/lists/list1` changing `ownerId` to `uidB` -> `PERMISSION_DENIED`.
8. **Orphan Item Create**: User A creates `/lists/nonexistent/items/item1` -> `PERMISSION_DENIED`.
9. **Cross-User Item Inject**: User B creates `/lists/listA/items/itemX` with `ownerId: uidB` -> `PERMISSION_DENIED`.
10. **Mismatched `listId` Field**: User A creates `/lists/listA/items/item1` with `listId: 'listOther'` -> `PERMISSION_DENIED`.
11. **Oversized Text Poisoning**: User A creates item with `text` length 501 or empty `""` -> `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: User A creates or updates list/item with `createdAt` or `updatedAt` set to a past client date instead of `request.time` -> `PERMISSION_DENIED`.
