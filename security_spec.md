# Security Specification — DocRxFind Firestore Rules (Including Rewards & Loyalty)

## 1. Data Invariants
1. **Strict PII Isolation (`/users/{userId}`)**: Patient profile documents contain sensitive PII. Only the verified owner (`request.auth.uid == userId`) can `get`, `create`, `update`, or `delete` their own document. Blanket `list` queries on `/users` are strictly forbidden.
2. **Contact Message Immutability (`/contactMessages/{messageId}`)**: Verified users create support tickets locked to their `uid` and `status == 'submitted'`. Only the owner can read/list their own messages; updates/deletes are denied.
3. **Rewards Wallet Integrity (`/reward_profiles/{userId}`)**:
   - Strictly isolated to the owner (and verified admin `ankitamandal2225@gmail.com` for payout refunds). Blanket `list` queries are forbidden for non-admins.
   - Wallet creation MUST start at `coins == 0`, `inrBalance == 0`, `totalAdsViewed == 0`, `totalWithdrawnInr == 0`, `dailyCheckInStreak == 0`, `createdAt == request.time`, `updatedAt == request.time`.
   - Earning updates are strictly capped to **exactly +10 Coins** (`₹0.10`, maintaining 40%+ admin margin / 60% user share), `totalAdsViewed + 1`, and require **15-second cooldown** (`existing().totalAdsViewed == 0 || request.time >= existing().lastTaskAt + duration.value(15, 's')`).
   - Withdrawal deduction updates require deducting **at least 10,000 Coins (₹100)** while keeping `coins >= 0`.
4. **Atomic Payout Queue (`/withdrawal_requests/{requestId}`)**:
   - Only verified owners may create a request with `status == 'Pending'`, `adminNote == ''`, `amountInr >= 100`, `coinsRequested == amountInr * 100`, and valid method-specific `paymentDetails` (`upi`, `paytm`, `bank`, `paypal`).
   - Creation enforces **atomicity (`getAfter`)**: the requester's `/reward_profiles/{uid}` `coins` balance MUST decrease by exactly `coinsRequested` in the same batch/transaction.
   - Only the verified admin (`email_verified == true && email == 'ankitamandal2225@gmail.com'`) may `list` all requests or transition a `Pending` request to `Approved` or `Rejected` (terminal state lock prevents double-approval or double-refund).
   - Deletes are forbidden (`allow delete: if false`) to preserve payout audit history.

## 2. Adversarial "Dirty Dozen" Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Wallet Read**: Anonymous client attempts `get(/reward_profiles/userA)` -> DENIED.
2. **Cross-User Wallet Read / PII Leak**: User B attempts `get(/reward_profiles/userA)` or `get(/withdrawal_requests/reqOfA)` -> DENIED.
3. **Fake Starting Coins**: User A attempts `create(/reward_profiles/userA)` with `coins: 50000` -> DENIED.
4. **Coin Minting Cheat**: User A attempts `update(/reward_profiles/userA)` adding `+1000` coins instead of `+10` -> DENIED.
5. **Cooldown Bypass**: User A attempts two task completions within 2 seconds -> DENIED by `duration.value(15, 's')`.
6. **Below-Minimum Withdrawal**: User A attempts `create(/withdrawal_requests/req1)` with `amountInr: 50, coinsRequested: 5000` -> DENIED.
7. **Unbacked Withdrawal (No Deduction)**: User A attempts `create(/withdrawal_requests/req1)` without atomically deducting coins from `/reward_profiles/userA` -> DENIED by `getAfter`.
8. **Shadow Field Injection**: User A attempts `create(/reward_profiles/userA)` with `isAdmin: true` -> DENIED by `hasOnly`.
9. **Self-Approval Attack**: User A attempts `update(/withdrawal_requests/req1)` setting `status: "Approved"` -> DENIED (not admin).
10. **Email Spoofing Admin Attack**: Attacker with `email: "ankitamandal2225@gmail.com"` and `email_verified: false` attempts `list(/withdrawal_requests)` or `update` -> DENIED.
11. **Terminal State Re-open / Double Refund**: Admin attempts `update(/withdrawal_requests/req1)` where `existing().status == 'Rejected'` back to `'Pending'` -> DENIED.
12. **Withdrawal Deletion / History Wipe**: User A or Admin attempts `delete(/withdrawal_requests/req1)` -> DENIED.
