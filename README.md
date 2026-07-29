# Quoting Assistant

AI-powered quoting and pricing assistant for small businesses. Turns a job description + your
pricing rules into a structured, editable quote in minutes. See [CLAUDE.md](./CLAUDE.md) for the
full product spec.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Supabase (Auth + hosted Postgres)
- Prisma ORM
- Anthropic API (Claude) for quote generation
- Stripe (subscription billing)

## Local setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Supabase project** at [supabase.com](https://supabase.com/dashboard) (free tier is
   fine). From Project Settings:
   - **API** → copy the Project URL and `anon public` key.
   - **Database** → copy the connection string. Use the pooled ("Transaction mode") URI for
     `DATABASE_URL` and the direct (non-pooled) URI for `DIRECT_URL`.

3. **Get an Anthropic API key** at [console.anthropic.com](https://console.anthropic.com/settings/keys).

4. **Copy the env file and fill it in**

   ```bash
   cp .env.example .env
   ```

   Stripe keys can be left blank until you're ready to test billing (see below).

5. **Push the database schema**

   ```bash
   npx prisma generate
   npx prisma db push
   ```

6. **Run the dev server**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000, sign up, and walk through onboarding.

## Stripe billing (optional for local dev)

1. Create a [Stripe account](https://dashboard.stripe.com/register) (test mode is on by default).
2. Create three recurring Products/Prices (Starter/Growth/Pro) under **Product catalog**, and put
   their price IDs in `STRIPE_PRICE_STARTER` / `_GROWTH` / `_PRO`.
3. Copy your test **Secret key** (Developers → API keys) into `STRIPE_SECRET_KEY`.
4. For webhooks locally, install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run:

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

   Copy the printed webhook signing secret into `STRIPE_WEBHOOK_SECRET`.

## Deploying

See the Vercel setup walkthrough your assistant gave you when this project was created — in short:
push this repo to GitHub, import it in Vercel, and add every variable from `.env.example` as a
Vercel environment variable (including a **live-mode** Stripe webhook secret for production).
