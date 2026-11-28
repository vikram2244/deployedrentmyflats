# Rent My Flats — Firestore Security Specification

## Data Invariants

1. **Identity & Role Integrity**: Users cannot self-assign `role: "admin"` during registration or elevate their own `role` during profile updates. Admin privileges derive exclusively from the verified bootstrap admin email or an entry in `/admins/{uid}` created by an existing admin.
2. **PII Isolation**: `/users/{uid}` documents contain email and phone numbers and are readable only by the profile owner (`request.auth.uid == uid`) or an admin. Public listings never expose owner phone/email unless `ownerContactVisible == true`. Public `/reviews/{reviewId}` documents contain zero PII (no email or phone fields).
3. **Listing Publication Integrity**: Public visitors can read only listings where `status == "published"`. Owners can create listings only as `draft` or `pending_review` with `featured == false` and cannot self-approve (`published`) or self-feature listings. Extended flat details (`videoUrl`, `securityDeposit`, `maintenanceFee`, `carpetArea`, `balconies`, `facing`, `nearbyLandmarks`, `houseRules`, etc.) are strictly schema-bounded.
4. **Review Moderation & Referential Integrity**: `/reviews/{reviewId}` documents require an existing `listingId` (`existsAfter`), enforce `authorUid == request.auth.uid` on non-admin create, prohibit non-admins from setting `verifiedVisit: true` or non-empty `adminReply`, and restrict public reads to `status == "published"`. Hidden reviews cannot be edited by non-admins.
5. **Enquiry Privacy & Referential Integrity**: Enquiries require an existing `listingId`, enforce `senderUid == request.auth.uid` on create, and are readable only by the sender, the listing owner (`ownerUid`), or an admin.
6. **Terminal State & Immutability**: `createdAt`, `ownerUid`, `authorUid`, `listingId`, `senderUid`, and `uid` are immutable after creation. Sold/rented listings cannot be edited by non-admins; resolved enquiries cannot be reopened by non-admins.
7. **Temporal Integrity**: All `createdAt`, `updatedAt`, and `savedAt` timestamps must strictly equal `request.time`.

## The Dirty Dozen Adversarial Payloads

1. **Self-Admin Registration**: Creating `/users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Role Escalation Update**: Updating `/users/{uid}` to change `role` from `"owner"` to `"admin"`. Expected: `PERMISSION_DENIED`.
3. **PII Snooping**: Authenticated user B calling `get` on `/users/{userA}`. Expected: `PERMISSION_DENIED`.
4. **Unverified Admin Email Spoof**: Request with admin email claim but `email_verified: false`. Expected: `PERMISSION_DENIED`.
5. **Self-Publishing Listing**: Owner creating `/listings/{id}` with `status: "published"` and `featured: true`. Expected: `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Updating a listing or review with an extra ghost field `isVerified: true`. Expected: `PERMISSION_DENIED`.
7. **Owner / Author UID Spoofing**: User A creating `/listings/{id}` with `ownerUid: userB` or `/reviews/{id}` with `authorUid: userB`. Expected: `PERMISSION_DENIED`.
8. **Reading Unpublished Listing or Hidden Review**: Unauthenticated visitor reading a `draft` listing or a `hidden` review. Expected: `PERMISSION_DENIED`.
9. **Review Moderation Bypass**: Non-admin creating or updating a review with `verifiedVisit: true` or forging an `adminReply`. Expected: `PERMISSION_DENIED`.
10. **Orphaned Enquiry / Review**: Creating an enquiry or review referencing a nonexistent `listingId`. Expected: `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating a listing or review with a client-forged `createdAt` not matching `request.time`. Expected: `PERMISSION_DENIED`.
12. **ID & Payload Poisoning**: Creating a document with an invalid 200-char ID, a 50-element `amenities` / `nearbyLandmarks` array, or a rating of `99`. Expected: `PERMISSION_DENIED`.
