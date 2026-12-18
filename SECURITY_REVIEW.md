# Evergreen Greetings — Security Review

## Reviewed local findings

- Greeting parameters are decoded with `URLSearchParams` and rendered with `textContent`, not HTML insertion.
- The order endpoint is a public configuration URL and must not contain a secret or spreadsheet ID.
- The frontend validates a correlated Apps Script response, expected delivery URL, and delivery-card fields.
- Customer details, submission keys, order IDs, and delivery URLs are not written to normal local logs.
- Demo gift details are browser-local and are not payment evidence.
- The service worker caches fixed static assets only and excludes personalized queries, POST submissions, and navigation responses.
- Contact configuration accepts only validated email addresses and HTTPS `wa.me` links.
- Proposed checkout controls remain disabled.

## Known risks and boundaries

- Anyone receiving a personalized URL can read its greeting values.
- A public Apps Script Web App is subject to abuse; server-side validation, honeypot, lock, and rate limits are defensive measures, not guaranteed spam prevention.
- Google Sheets is an interim private admin store, not an authenticated application backend.
- Demo localStorage is editable and must never be used for real funds.
- GitHub Pages cannot add server-side response security or per-link metadata.

## Not performed

No live endpoint submission, Google Sheet mutation, external security scan, penetration test, or public account configuration was performed.

## Future backend requirements

Use a provider-backed server for authenticated admin access, role enforcement, signed sessions, server-controlled secrets, audit logs, encrypted data handling, retention controls, exports, backups, webhook verification, and least-privilege data access.
