# Visitor Reports in Settings

## What will change
- Add a Reports tab to admin Settings with a paginated, searchable list of recent visitor sessions.
- Show a pseudonymous visitor ID, traffic source/referrer, device platform, browser, landing page, and visit time; do not collect names, phone numbers, or IP addresses.
- Record one first-party visit per browser tab session, independent of third-party pixel settings.

## Technical details
- Add a `visitor_reports` table with narrow anonymous insert rules and admin-only read access through RLS; include the required Data API grants and indexes.
- Collect session metadata in the existing tracking component and render the report in the existing Settings screen.
- Verify database access rules, the Settings report flow, and the preview build signal without changing unrelated findings.