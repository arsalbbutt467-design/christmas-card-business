# Evergreen Greetings — Release Checklist

Draft: owner review required. This repository is not deployed or published by local changes.

## Before release

- [ ] Review all local changes and confirm no live file was changed.
- [ ] Run `node tests/verify-project.js`.
- [ ] Open the homepage, editor, order form, and all information pages locally.
- [ ] Test desktop and narrow mobile widths; confirm no horizontal overflow.
- [ ] Verify all eight designs and both occasions.
- [ ] Verify special characters, emoji, copy-link, and reset behavior.
- [ ] Confirm the existing Apps Script endpoint in `script.js` is unchanged.
- [ ] Confirm pricing is inactive and all packages say `PROPOSED · INACTIVE`.
- [ ] Confirm contact fields remain blank until real owner-approved details exist.
- [ ] Confirm legal pages are marked draft and have owner/legal review.

## External verification (owner approval required)

- [ ] Publish only to the approved GitHub Pages branch/configuration.
- [ ] Run an isolated test order, delete the test row, and verify the private sheet.
- [ ] Retry the isolated test with the same submission key only in the approved environment.
- [ ] Confirm no test order or test data remains in production.
- [ ] Verify HTTPS PWA installation and offline fallback.
- [ ] Verify Google Search/OG metadata after deployment.
- [ ] Obtain approval before activating any payment provider or live checkout.

## Not authorized locally

No deployment, push, production order, sheet write, account registration, payment activation, credential storage, or public/admin access change.
