@AGENTS.md

# Product spec

Guidance for Claude Code when working in this repository. This project is an **AI-powered quoting and pricing assistant** for small businesses — a web app that helps any business quoting custom jobs (trades, contractors, consultants, service businesses) generate accurate, profitable quotes in minutes instead of hours.

## Product Summary

- **Who it's for**: small businesses that price bespoke jobs rather than selling fixed-price products.
- **Core value**: turn "job description + business pricing rules" into a structured, editable quote, fast.
- **Business model**: monthly SaaS subscription (Starter / Growth / Pro tiers, gated by quotes-per-month and seats).
- **North star metric**: time saved per quote. Every feature decision should ask "does this get a usable quote in front of the business owner faster, without hurting margin accuracy?"

## MVP Scope (build this first — resist scope creep)

1. **Auth & business onboarding** — sign up, create a business profile.
2. **Pricing profile** — labor rate(s), a material/cost list, target margin %. This is the data the AI grounds every quote in.
3. **Job intake form** — free-text description of the job (title, scope, notes). Keep this simple; do not build photo/voice intake in the MVP.
4. **AI quote generation** — call the Claude API with the business's pricing profile + job description, return a structured line-item breakdown (labor hours × rate, materials, markup, total).
5. **Quote editor** — the generated quote is a *draft*. Owner must be able to adjust any line item, quantity, or price before it's final. Never auto-send without explicit user action.
6. **Quote output** — generate a clean, shareable quote (PDF or shareable link) with business branding (logo, name, contact info).
7. **Quote history dashboard** — list of past quotes, status (draft/sent/won/lost), and running average margin.
8. **Billing** — Stripe subscription checkout and tier enforcement (quote volume limits).

Explicitly **out of scope for MVP**: integrations (QuickBooks/Jobber/etc.), team roles/permissions beyond a single owner account, photo-based job intake, aggregate pricing-benchmark features, mobile app. Note these in code comments as "Phase 2" where relevant, but don't build them yet.

## Tech Stack

- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS
- **Backend**: Next.js API routes / server actions (keep it in one repo for MVP speed)
- **Database**: PostgreSQL via Prisma ORM (Supabase-hosted)
- **Auth**: Supabase Auth
- **AI**: Anthropic API (Claude) for quote generation — see "AI Integration" below
- **Payments**: Stripe (Checkout + Billing for subscriptions)
- **PDF generation**: lightweight, print-to-PDF shareable quote page for MVP; `@react-pdf/renderer` is installed for a proper downloadable PDF endpoint as a fast follow
- **Hosting**: Vercel (frontend/API) + Supabase Postgres

## Data Model

```
User
  id, email, name, businessId

Business
  id, name, logoUrl, contactInfo, subscriptionTier

PricingProfile (belongs to Business)
  id, businessId, defaultLaborRate, targetMarginPercent
  materials: MaterialCost[]

MaterialCost
  id, pricingProfileId, name, unit, unitCost

Quote
  id, businessId, clientName, clientContact, jobDescription,
  status (draft | sent | won | lost),
  subtotal, marginPercent, total, createdAt

QuoteLineItem
  id, quoteId, type (labor | material | markup),
  description, quantity, unitCost, total
```

See [prisma/schema.prisma](./prisma/schema.prisma) for the authoritative, currently-implemented schema.

## AI Integration Guidance

- The quote-generation call (`src/app/api/quotes/generate/route.ts`) takes the business's `PricingProfile` (rates, materials, margin target) + the raw job description, and returns **structured JSON** (line items), not prose. The system prompt specifies the exact JSON schema expected, and the response is parsed/validated with zod before being written to the DB.
- The AI's output is always a **draft/suggestion** — the quote editor lets the user edit every line item before sending.
- Handle AI failures gracefully (rate limits, malformed JSON, timeouts) — fall back to a blank editable quote form rather than blocking the user.
- Phase 2: log AI input/output pairs (with business consent) as the foundation for a pricing-benchmark feature.

## Coding Conventions

- TypeScript everywhere, strict mode on.
- Server-side validation of all pricing inputs (never trust client-side math for money).
- Money values: store as integers (cents), never floats.
- Keep components small and colocated with the feature they serve (`/app/quotes/`, `/app/pricing-profile/`, etc.).
- Write a short comment above any AI prompt explaining what the model is expected to return and why.

## Working Style for This Repo

- Build vertically (one full feature end-to-end) rather than horizontally (all backend, then all frontend). A working "create quote" flow beats a half-built everything.
- Favor shipping the MVP feature list above over adding polish or extra features not listed here.
- When in doubt about a product decision not covered here, default to whatever saves the business owner the most time with the least risk to their margin.
