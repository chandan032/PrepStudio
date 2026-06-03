# Security Specification for InterviewPrep Tracker

## Data Invariants
1. **Ownership Integrity**: Every document in the `/users/{userId}/...` path MUST have a `userId` field that exactly matches the `{userId}` path variable and `request.auth.uid`.
2. **Immutable Identity**: The `id`, `userId`, and `createdAt` fields must never be changed after document creation.
3. **Schema Strictness**: All writes (create/update) must conform to the defined schema regarding field types, enum values, and collection constraints.
4. **Relational Consistency**: A `Solution` must reference a valid `questionId`.

## The "Dirty Dozen" Payloads

### 1. Identity Spoofing (Create)
Attempt to create a sheet for myself but set the `userId` in the data to another user.
```json
{ "id": "sheet1", "name": "Fake Sheet", "userId": "victim_uid", "createdAt": "2023-01-01T00:00:00Z" }
```
**Expected**: `PERMISSION_DENIED`

### 2. Identity Poisoning (Path Injection)
Attempt to use a massive 2KB string as a document ID.
**Expected**: `PERMISSION_DENIED` (via `isValidId` size check)

### 3. Resource Exhaustion (DoS)
Attempt to inject a 10MB string into the `title` field.
**Expected**: `PERMISSION_DENIED` (via `.size()` check)

### 4. Privilege Escalation (Shadow Field)
Attempt to add an `isAdmin: true` field to a user profile or any document.
**Expected**: `PERMISSION_DENIED` (via `affectedKeys().hasOnly()` or strict schema size check)

### 5. State Shortcutting (Enum Bypass)
Attempt to set a question's difficulty to "GOD_MODE".
```json
{ "difficulty": "GOD_MODE" ... }
```
**Expected**: `PERMISSION_DENIED`

### 6. Relational Orphan (Solution)
Attempt to create a solution without a `questionId`.
**Expected**: `PERMISSION_DENIED`

### 7. Time Machine Attack (Update)
Attempt to update the `createdAt` timestamp of a document.
**Expected**: `PERMISSION_DENIED`

### 8. The Blanket List Scraper
Attempt to list all questions across all users (if rules were too permissive).
**Expected**: `PERMISSION_DENIED`

### 9. Cross-Tenant Read
Attempt to `get()` a document belonging to another user using its known ID.
**Expected**: `PERMISSION_DENIED`

### 10. Bulk Injection (DoS)
Attempt to add 1,000,000 topics to the `topicIds` list.
**Expected**: `PERMISSION_DENIED` (via `.size()` list check)

### 11. Immutable Field Tampering
Attempt to change `questionId` in an existing `Solution`.
**Expected**: `PERMISSION_DENIED`

### 12. Type Mismatch
Attempt to set `status` to an integer instead of a string.
**Expected**: `PERMISSION_DENIED`

## The Test Runner
The following tests are implemented in `firestore.rules.test.ts` using the `@firebase/rules-unit-testing` library.
