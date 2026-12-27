# Food delivery review app (Tiffin Trail)

**Live app: https://food-delivery-review-app.vercel.app**

A landing page with restaurant browsing (cuisine filters, overall ratings on every card), a restaurant page with the menu and reviews, and a review page. Next.js, with all data in Neon PostgreSQL. Yellow and white theme.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env` and set `DATABASE_OWNER_URL` to your Neon connection string.
3. `npm run db:setup` creates the tables, the sample data and a restricted role for the app, and saves that role's `DATABASE_URL` to `.env`.
4. `npm run dev`, then open http://localhost:3000

Run `npm run db:setup` again at any time to give the sample customer new orders to review. It deletes nothing.

## Deploy

Deployed on Vercel as the `food-delivery-review-app` project, connected to this repo so every push to `main` deploys (`vercel.json` sets the Next.js framework and the `cle1` region, next to the Neon database). `DATABASE_URL` is set in the project's environment variables. Do not add `DATABASE_OWNER_URL`.

## Good to know

- There is no sign-in. Every review is written by one sample customer, set in `lib/customer.ts`.
- Reviews that fail the automated checks are saved as `held`. There is no moderation screen yet.
- All restaurants, people and reviews are made up. Food photos are from Unsplash.
