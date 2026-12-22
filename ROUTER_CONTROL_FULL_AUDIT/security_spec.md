# Router Control — Phase 3 Security Specification (`security_spec.md`)

## 1. Core Data Invariants
1. **Default-Deny Baseline**: Every unspecified Firestore path fails closed (`allow read, write: if false`).
2. **Verified Identity & Zero Client-Claim Trust**: Every authenticated write requires `request.auth != null && request.auth.token.email_verified == true`. Admin status is checked exclusively against either a verified bootstrapped email (`REDACTED_ADMIN_EMAIL@example.com` WITH `email_verified == true`) or existence of `/admins/{request.auth.uid}`. Client-provided `role` claims are never trusted.
3. **PII Isolation**: `/users/{uid}` contains `email` and `fcmTokens` and may only be read by `uid == request.auth.uid` or `isAdmin()`. No blanket `allow list: if isSignedIn()`.
4. **Immutable Bonus Ledger (`deviceBonuses/{stableDeviceKey}`)**: Once a device receives its 3GB one-time bonus, its ledger document is permanently locked (`update` and `delete` forbidden). Deleting and re-creating a document in `/devices` cannot re-grant the 3GB bonus.
5. **Idempotent Monthly Renewal (`monthlyCycles/{YYYY-MM}`)**: A renewal lock document is create-only (`update` and `delete` forbidden). Executing renewal twice for the same `YYYY-MM` is rejected atomically.
6. **Immutable Financial/Usage/Audit Ledgers**: `/quotaAdditions`, `/usageRecords`, and `/auditLogs` are create-only (`update` and `delete` forbidden even for admins) to preserve tamper-evident history.
7. **Server Timestamp Integrity**: `createdAt`, `updatedAt`, `grantedAt`, and `executedAt` must equal `request.time`. Client-forged timestamps are rejected.
8. **Strict Schema & ID Guards**: Every document ID path variable on `get`/`create`/`update`/`delete` is checked with `isValidId()`. Every string and bounded array enforces `.size()` limits. Every `create` checks `hasAll` and `hasOnly`, and every `update` runs `isValid[Entity](incoming())` plus `diff().affectedKeys().hasOnly(...)` and immutable-field equality checks.
9. **Quota & Ownership Isolation**: Standard (`member`) users can only read/list records in `/people`, `/devices`, `/quotas`, `/quotaAdditions`, and `/usageRecords` where `resource.data.ownerUid == request.auth.uid`. All administrative writes (lines, quotas, renewals, bonuses, settings, router nodes, access states) require `isAdmin()`.
10. **Non-Overlapping Sandbox**: Development/local preview data in `localStorage` is isolated and never auto-uploaded to production Firestore.

## 2. The "Dirty Dozen" Adversarial Payloads
Each payload below MUST return `PERMISSION_DENIED`:

| # | Attack Name | Target Path | Adversarial Action / Payload | Pillar Violated |
|---|---|---|---|---|
| 1 | Unauthenticated Read | `/people/p1` | `get` with `auth = null` | Default Deny / Auth |
| 2 | Unverified Admin Email Spoof | `/lines/line-1` | `create` with `{ email: 'REDACTED_ADMIN_EMAIL@example.com', email_verified: false }` | Email Verification |
| 3 | Self Privilege Escalation (Create) | `/users/u2` | `create` by `u2` with `{ uid: 'u2', role: 'admin', ... }` | RBAC / Self-Assign |
| 4 | Self Privilege Escalation (Update) | `/users/u2` | `update` by `u2` changing `role` from `'member'` to `'admin'` | Tiered Identity / Immutability |
| 5 | Cross-User PII Read | `/users/u1` | `get` by `u2` (`u2 != u1`, non-admin) | PII Isolation |
| 6 | Blanket List Scraping | `/people` | `list` by `u2` without `where('ownerUid', '==', 'u2')` | Secure List Queries |
| 7 | Shadow Ghost Field Injection | `/people/p1` | `create` by admin with valid fields + `{ isSuperVerified: true }` | Strict Keys (`hasOnly`) |
| 8 | Oversized ID Poisoning | `/devices/` + `'a'.repeat(200)` | `create` by admin with 200-char ID or invalid chars (`../bad`) | Path Variable Hardening |
| 9 | Client Timestamp Forgery | `/auditLogs/log1` | `create` by admin with `createdAt: Timestamp.fromMillis(0)` | Temporal Integrity |
| 10 | Tampering With Audit Logs | `/auditLogs/log1` | `update` or `delete` even by verified admin | Append-Only Ledger |
| 11 | Re-claiming 3GB Device Bonus | `/deviceBonuses/aa-bb-cc` | `delete` or `update` existing ledger doc even by admin | One-Time Bonus Invariant |
| 12 | Duplicate Monthly Renewal | `/monthlyCycles/2026-12` | `update` or `delete` existing lock doc (or overwriting via `set`) | Idempotent Renewal |
| 13 | Non-Admin Self-Quota Top-Up | `/quotaAdditions/add1` | `create` by `u2` adding `50` GB to their own quota | Admin-Only Write |
| 14 | Value Poisoning on Update | `/devices/d1` | `update` by admin setting `accessState: 12345` or `usedBytesThisCycle: -99` | Blueprint Validation on Update |
