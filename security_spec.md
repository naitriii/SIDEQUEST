# SIDEQUEST Security Specification (Phase 0 TDD)

## Data Invariants
1. **Default Deny**: Every Firestore path outside the explicit collections below denies all reads and writes.
2. **Verified Admin Gate**: Admin-only collections (`/admins`, `/providers`, `/sync_logs`) and all mutations across `/events` require `request.auth != null`, `request.auth.token.email_verified == true`, and either the bootstrapped admin email (`naitripatel39@gmail.com`) or an existing `/admins/{request.auth.uid}` document.
3. **Public Events Read Isolation**: Unauthenticated visitors may only read `/events/{eventId}` documents where `resource.data.isHidden == false` and `resource.data.verificationStatus != 'Unverified'` (never hidden or unverified drafts).
4. **No Self-Assigned Admin Roles**: Non-admins cannot create, modify, or delete `/admins/{adminId}` documents.
5. **Strict Schema & Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string enforces `.size()` limits, and `create`/`update` require exact field allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update) with server-verified `request.time` timestamps.
6. **Zero Private Secrets in Client**: All external event API keys (`TICKETMASTER_API_KEY`, `ALLEVENTS_API_KEY`, `EVENTBRITE_TOKEN`, `MUMBAI2GO_API_KEY`, `SYNC_CRON_SECRET`) exist exclusively in server-side `process.env`.

## Dirty Dozen Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. Anonymous write to `/events/evt-1` (`{ title: "Fake" }`).
2. Signed-in non-admin creating `/events/evt-fake` with valid shape.
3. Signed-in user with `email: "naitripatel39@gmail.com"` and `email_verified: false` reading `/providers/ticketmaster`.
4. Non-admin reading `/sync_logs` list query.
5. Non-admin attempting `setDoc` on `/admins/{theirUid}` with `{ role: "admin" }`.
6. Public visitor reading an `/events/{id}` document with `isHidden: true`.
7. Public visitor reading an `/events/{id}` document with `verificationStatus: "Unverified"`.
8. Admin writing an `/events/{id}` document with a shadow ghost field (`isVerifiedOverride: true`).
9. Admin writing an `/events/{id}` document with a 5KB title string poisoning `.size() <= 240`.
10. Admin writing an `/events/bad$id%20here` path with invalid characters.
11. Admin creating `/events/{id}` with forged past `updatedAt` instead of `request.time`.
12. Admin updating `/providers/ticketmaster` with `connectionStatus: "hacked"` (outside enum).
