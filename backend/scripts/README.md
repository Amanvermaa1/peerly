# Mongo → Firestore migration

Run this yourself. The script never deletes Mongo data.

```powershell
cd backend
npm run migrate:firestore -- --dry-run
npm run migrate:firestore
```

Prerequisites:

- Real `MONGODB_URI` and `FIREBASE_SERVICE_ACCOUNT_JSON` in `backend/.env`.
- Every Mongo user must already exist in Firebase Auth. The script matches by
  stored `firebaseUid`, then by email (case-insensitive). Unmatched users are
  skipped with a warning; create the Firebase Auth account and rerun.
- Run from a trusted machine with network access to both Mongo and Firestore.

## What is copied

| Mongo source            | Firestore target                       |
| ----------------------- | -------------------------------------- |
| `User`                  | `users/{firebaseUid}`                  |
| `User.fcmTokens`        | `users/{uid}/private/tokens/{token}`   |
| `Interview`             | `interviews/{mongoId}`                 |
| `Sheet`                 | `sheets/{mongoId}`                     |
| `Question`              | `questions/{mongoId}`                  |
| `Note`                  | `notes/{mongoId}`                      |
| `Resume`                | `resumes/{firebaseUid}`                |
| `GitHubData`            | `platformData/{uid}/github`            |
| `LeetCodeData`          | `platformData/{uid}/leetcode`          |
| `CodeforcesData`        | `platformData/{uid}/codeforces`        |

`userId` / `authorId` / `user` values that match a migrated Mongo user are replaced with
`ownerUid`. The original value is discarded; `legacyMongoId` keeps the source
ID for audit. `password`, `__v` and `fcmTokens` are never copied onto the user
profile document.

## Cutover order

1. Deploy Firebase rules from `firestore.rules` and `storage.rules`.
2. Generate a VAPID key pair and put the public key in `frontend/.env`.
3. Run the dry run, review skipped users, then run the real migration.
4. Verify document counts in the Firebase Console.
5. Restart the API. New writes go to Firestore through the Admin SDK.
6. Keep the migration-only Mongo instance running until all reads have been
   verified, then remove `MONGODB_URI` from `backend/.env` and stop that instance.
   Docker Compose no longer starts Mongo at runtime.

Firestore writes from clients stay read-only for the migrated collections; all
mutations go through Express so author and ownership come from the verified ID
token.
