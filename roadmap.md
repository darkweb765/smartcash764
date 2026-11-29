# Roadmap

- [x] Wake paused Lovable Cloud backend (user reported app stuck loading / registration "Failed to fetch")
- [x] Add `privacy_accepted_at` column to profiles
- [x] Backfill existing users as already accepted (623/623 confirmed)
- [x] Save `privacy_accepted_at` on registration in Register.tsx / ensureUserRecords
- [x] Make "Privacy Policy" text link to new /privacy page (route added)
- [x] Confirm app builds cleanly after wake-up
- [ ] Add searchable multi-country phone registration while preserving email registration and login
- [ ] Normalize and validate supported phone numbers, and associate country details with the user account
- [ ] Verify phone sign-in, existing email sign-in, and mobile registration behavior
