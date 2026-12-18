# Evergreen Greetings — Admin Roadmap

## Safe current Google Sheet workflow

The private `Orders` sheet can support:

- Reviewing order rows
- Searching and filtering by order ID, customer, occasion, status, or date
- Viewing card details and delivery URLs
- Updating payment and fulfillment status
- Manually correcting instructions
- Exporting and backing up spreadsheet data

Only authorized spreadsheet users may access it. Do not expose the sheet publicly, enter payment secrets, or rely on demo gift state as payment evidence.

## Features requiring an authenticated backend

- Secure login and role-based access
- Search across controlled server indexes
- Customer detail access policies
- Payment reconciliation and provider events
- Fulfillment assignments and history
- Cancellations and refund tracking
- Notes and immutable audit history
- Bulk export controls
- Automated backups, retention, deletion, and recovery
- Session timeout, MFA, CSRF, rate limits, and security monitoring

## Roles

Suggested roles are owner, operations, support, and auditor. Grant least privilege. Owners approve status/payment changes; operations fulfill cards; support may view limited customer details; auditors receive read-only history.

An insecure frontend password or public dashboard must not replace this backend.
