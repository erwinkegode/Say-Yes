# Security Specification — SayYes Studio

## Data Invariants
1. A `Proposal` document under `/proposals/{cardId}` can only be created, read, listed, updated, or deleted by its authenticated `ownerId == request.auth.uid`.
2. `ownerId`, `cardId`, and `createdAt` on a `Proposal` are immutable after creation; `createdAt` must equal `request.time`.
3. A `ProposalReply` document under `/proposals/{cardId}/replies/{replyId}` may be created by a recipient without requiring sign-in, ONLY if the parent `/proposals/{cardId}` exists, `cardId` matches the path, `answer == 'yes'`, `dodgeCount` is an integer in `[0, 500]`, `confirmationRounds` is an integer in `[0, 50]`, `repliedAt == request.time`, and no extra shadow fields exist.
4. `ProposalReply` documents are strictly unreadable and unlistable by unauthenticated visitors or other signed-in users; only the parent proposal's `ownerId` may `get`, `list`, or `delete` them. Updates to replies are always denied.
5. No email addresses, phone numbers, or user PII are stored inside `proposals` or `replies`.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `get` / `list` on `/proposals` → denied (`isSignedIn()` required).
2. Creator A reading or deleting Creator B's `/proposals/{cardId}` → denied (`ownerId == request.auth.uid`).
3. Creating a `Proposal` with spoofed `ownerId` not equal to `request.auth.uid` → denied.
4. Creating a `Proposal` with an extra shadow field `isAdmin: true` → denied (`hasOnly`).
5. Creating a `Proposal` with a 200-character junk `cardId` containing symbols → denied (`isValidId`).
6. Creating a `Proposal` with a client-forged `createdAt` timestamp → denied (`== request.time`).
7. Updating a `Proposal` to alter `ownerId`, `cardId`, or `createdAt` → denied (immutable + `affectedKeys().hasOnly`).
8. Creating a `ProposalReply` for a non-existent `cardId` → denied (`exists(...)` Master Gate).
9. Creating a `ProposalReply` with `answer: "no"` or invalid `dodgeCount: 99999` → denied.
10. Creating a `ProposalReply` with mismatched `cardId` or extra shadow field `bypass: true` → denied.
11. Unauthenticated or non-owner `get` / `list` on `/proposals/{cardId}/replies` → denied.
12. Attempting to `update` an existing `ProposalReply` → denied (`allow update: if false`).
