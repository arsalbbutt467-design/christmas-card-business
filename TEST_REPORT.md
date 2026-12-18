# Evergreen Greetings — Test Report

## Automated local verification

Run:

```text
node tests/verify-project.js
```

The suite checks required files, JavaScript syntax, all eight design names, the existing endpoint string, local references, duplicate IDs, homepage main-landmark structure, SEO metadata, sitemap entries, inactive pricing, empty contact configuration, PWA manifest/cache safeguards, URL round trips, and absence of test submission scripts.

It does not submit a form or write test data externally.

**Most recent local run:** 14 checks passed, 0 failed.

## Manual verification still required

- Browser render at desktop, tablet, and mobile widths
- Editor interactions and all design previews
- Order form HTML validation and timeout/error states
- Live Apps Script response correlation
- PWA install prompt and offline navigation
- External social sharing
- Full HTML/CSS/accessibility review

These checks require a browser and, for end-to-end order confirmation, explicit owner approval of an isolated test environment.
