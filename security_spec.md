# Security Specification — Doctors Khoj Firestore Rules

## 1. Data Invariants
1. **Strict PII Isolation (`/users/{userId}`)**: Patient profile documents contain sensitive PII (`fullName`, `age`, `mobileNumber`, `address`, `healthIssueDetails`, `emergencyContactPhone`). Only the verified owner (`request.auth.uid == userId`) can `get`, `create`, `update`, or `delete` their own document. Blanket `list` queries on `/users` are strictly forbidden (`allow list: if false`).
2. **Identity & Immutable Fields**: `uid` and `createdAt` are locked to `request.auth.uid` and `request.time` at creation and cannot be modified during updates.
3. **Bounded Payloads & Schema Integrity**: Every string field enforces explicit `.size()` bounds and regex checks matching `firebase-blueprint.json`; `savedProviderIds` is strictly bounded to `<= 50` entries with first-element type validation.
4. **Contact Message Immutability (`/contactMessages/{messageId}`)**: Authenticated verified users can create support tickets with their own `uid`, `status == 'submitted'`, and `createdAt == request.time`, and may only read/list messages where `resource.data.uid == request.auth.uid`. Client updates and deletes are denied (`allow update, delete: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Anonymous client attempts `get(/users/userA)` -> DENIED.
2. **Cross-User PII Leak**: User B attempts `get(/users/userA)` -> DENIED.
3. **Users Collection Scraping**: User A attempts `list(/users)` -> DENIED.
4. **Identity Spoofing on Profile Create**: User A attempts `create(/users/userA)` with `uid: "userB"` -> DENIED.
5. **Shadow Field Injection (Ghost Field)**: User A attempts `create(/users/userA)` adding `isAdmin: true` or `role: "admin"` -> DENIED by `hasOnly`.
6. **Unverified Email Write**: User with `email_verified: false` attempts `create(/users/userA)` -> DENIED.
7. **Timestamp Forgery**: User A attempts `create(/users/userA)` with backdated client `createdAt` instead of `request.time` -> DENIED.
8. **Immutable Field Tampering**: User A attempts `update(/users/userA)` changing `createdAt` or `uid` -> DENIED.
9. **Resource Poisoning / Denial of Wallet**: User A attempts `update(/users/userA)` with a 50KB `address` string or 500 items in `savedProviderIds` -> DENIED.
10. **Path Variable ID Poisoning**: User A attempts `create(/contactMessages/<200-char-invalid-id$!>)` -> DENIED by `isValidId`.
11. **Contact Message Spoofing / Cross-User Listing**: User B attempts `list(/contactMessages)` without matching `uid == userB`, or `create` with `uid: "userA"` -> DENIED.
12. **Ticket Tampering**: User A attempts `update(/contactMessages/msg1)` to alter `status` from `'submitted'` to `'resolved'` -> DENIED.
