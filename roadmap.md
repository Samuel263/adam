# Cascade migration

- [x] Redesign provider selection, connect paginated model catalogs, and verify light/dark themes and phone layouts.

- [x] Restore main-page loading and verify the provider-logo regression fix.

- [x] Inspect the Bolt export and record every detected capability.
- [x] Connect Lovable Cloud and enable email/password accounts.
- [x] Recreate the database schema and owner-only access rules.
- [x] Recreate the complete Cascade interface, preferences, assets, and chat behavior.
- [x] Add account confirmation and password-recovery routes needed for migrated users.
- [x] Verify the build, unit tests, account screens, simulated chat flows, preferences, mobile layouts, policies, and security linter.
- [x] Complete the multilingual provider manager with branded presets, search/categories, custom endpoints, encrypted keys, local providers, and Transformers catalogs.
- [x] Wire selected providers into chat replies; verify native remote request handling in tests and local setup/chat/error flows in a temporary account with mocked provider responses.
- [ ] Verify paid remote providers with valid user-supplied provider keys and Transformers execution on a supported device; no real provider credentials or downloaded browser model were used in the checks.
- [ ] Clarify the previous "45!" follow-up when its intended change is supplied.
- [ ] Verify live email confirmation, password setup, chat CRUD, and cross-user privacy with a confirmed user account.
- [ ] Import existing profiles, users, chats, and messages when CSV/JSON exports with emails and original IDs are supplied.
- [ ] Publish the remodel after user review and approval.
