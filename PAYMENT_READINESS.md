# Evergreen Greetings — Payment Readiness

This document separates verified repository facts from items requiring current provider confirmation.

## System A: Customer pays for a card

**Current fact:** The order form records a request only. It does not calculate an approved price, collect payment, verify a transaction, or receive payment webhooks.

**Future architecture:** A trusted backend must load prices and currency from server-controlled data, generate an order ID, create a hosted-provider checkout session, verify signed webhooks, match amount/currency/order/transaction IDs, and set payment and fulfillment statuses independently.

**Duplicate prevention:** Store provider transaction IDs uniquely, use idempotency keys, and reconcile expired or repeated sessions.

**Receipts/refunds:** Generate server-side records and use provider evidence for receipts, cancellations, disputes, and refunds.

## System B: Real money gift

**Current fact:** Gift controls are demo-only. No real payment or payout is available.

**Future architecture:** A separate approved provider flow would need merchant eligibility, sender-funded transaction verification, recipient identity/consent controls, explicit payout approval in Pakistan and recipient regions, signed status updates, KYC, sanctions/fraud checks, refunds, clawbacks, ledger records, and dispute handling.

The inactive Supabase schema is not connected and must not be used as payment evidence.

## Provider information

Safepay may be a candidate for System A only. The repository contains a prior 2026-02-13 review, but fees and eligibility may change. Owner confirmation is required directly with the provider for merchant eligibility, service/category approval, payment methods, charge/settlement currencies, conversion and settlement fees, refund/dispute handling, required documents, and payout capability.

Stripe is not a suitable default for a Pakistan-based standard account until current eligibility is confirmed in writing. Lemon Squeezy and other providers require separate use-case and product approval.

No provider account was registered and no provider was activated.
