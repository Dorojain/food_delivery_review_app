# Tiffin Trail: food delivery with honest reviews

**Live app: https://food-delivery-review-app.vercel.app**
**PRD: [PRD: Restaurant reviews (Google Doc)](https://docs.google.com/document/d/1Xo8Y3r0hNJyO0zXujGxjaD5cTlmlovEEBRU8Hv_s75A/edit?usp=sharing)**

A food delivery web app where customers pick a restaurant on evidence instead of guesswork. Every rating comes from a delivered order. The restaurant page shows the overall score, the spread of stars, the menu and the reviews.

This README follows the project from start to finish: the problem, the product, the code, the tools and services, and how it was built and deployed with an AI coding agent.

## Contents

1. [The problem](#1-the-problem)
2. [What the app does](#2-what-the-app-does)
3. [Product rules](#3-product-rules)
4. [Tech stack](#4-tech-stack)
5. [Architecture](#5-architecture)
6. [Data model](#6-data-model)
7. [API and server actions](#7-api-and-server-actions)
8. [Security and privacy](#8-security-and-privacy)
9. [Tools and services](#9-tools-and-services)
10. [How it was built with AI](#10-how-it-was-built-with-ai)
11. [Deployment](#11-deployment)
12. [Run it locally](#12-run-it-locally)
13. [Project structure](#13-project-structure)
14. [Not built yet](#14-not-built-yet)

---

## 1. The problem

The full product requirements are in the **[PRD](https://docs.google.com/document/d/1Xo8Y3r0hNJyO0zXujGxjaD5cTlmlovEEBRU8Hv_s75A/edit?usp=sharing)**. In short:

- **Problem.** Users have no information to help them pick a restaurant. Choices are close to random, and order numbers are unstable.
- **Who has it.** New users, and existing users who are not power users.
- **Why now.** Bad food experiences are rising and orders are falling. Most users say they have too little information about restaurants.
- **Goal.** Help new and occasional users choose a restaurant with confidence, using reviews they trust.
- **How success is measured.** The PRD tracks four product metrics, one per step:
  - Write: share of delivered orders that get a review.
  - Coverage: restaurants with 10 or more ratings.
  - Read: visitors who see the reviews.
  - Decide (primary): sessions that end in an order.
- **What we learned from others.** The PRD compares Swiggy, Zomato, Deliveroo and Just Eat UK. From them it takes:
  - Tie every review to an order.
  - Plan for fake reviews from day one.
  - Hold back a score until it means something.
  - Count only recent ratings.

## 2. What the app does

| Page | What you see |
| --- | --- |
| **Home** (`/`) | The brand line "Good food, honestly rated.", food photos, headline numbers (restaurants, verified ratings, cuisines, fastest delivery), a "How it works" section and the restaurant list. |
| **Restaurant list** (on the home page) | Restaurant cards with a photo, cuisine, area, delivery time and price for two. Each card shows the overall rating, star count and number of ratings, with the line "For full reviews, check out the restaurant page." Filter chips narrow the list by cuisine. |
| **Restaurant page** (`/restaurants/[id]`) | The rating summary, then the menu and the reviews. The summary has the score, rating count, a 5 to 1 star spread and a "Rate your order" button. Reviews sort by newest or highest rating, and "Show more" loads 10 at a time. |
| **Review page** (`/restaurants/[id]/review`) | The sample customer's delivered orders that can still be reviewed. Food stars are required. Delivery stars and a comment of up to 500 characters are optional. |

The design is a yellow and white theme. It works on phones and desktops, and it can be used by keyboard and screen reader.

## 3. Product rules

These come from the PRD and are enforced on the server.

- **Verified orders only.** A review needs a delivered order that belongs to the customer.
- **One review per order**, within **14 days** of delivery. A review can't be edited after it is submitted.
- **Score.** The score is the average of published food ratings from the **last 12 months**, to one decimal place.
- **Minimum ratings.** Below **10 ratings** a restaurant shows "New" and "Not enough ratings yet" instead of a score.
- **Food and delivery stay separate.** Delivery stars never change a restaurant's score.
- **List ranking.** Restaurants with a score come first, highest first; a tie goes to the one with more ratings. Restaurants without a score follow, fastest delivery first.
- **Sorting.** Sorting changes only the order. It never hides a review.
- **Automated checks** (`lib/review-checks.ts`). A review is held, not published, if its comment has any of these:
  - abuse
  - an email address
  - a link
  - a phone number
  - gibberish
  - the same text as an earlier review

  Low ratings are never held for being low.
- **Names.** Other customers see only the reviewer's first name.

**Change from the PRD.** The PRD left scores off the restaurant list. The product owner later asked for the overall rating on every list card, so the app shows it.

## 4. Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| Framework | **Next.js 16.5** (App Router) | Server components, server actions, route handlers and Partial Prerendering in one framework |
| UI | **React 19.3** | Server and client components; `useTransition` keeps the review form responsive while it saves |
| Language | **TypeScript 5** | Typed data from the database to the page; `next typegen` types the route params |
| Database | **PostgreSQL on Neon** (serverless Postgres, AWS us-east-2) | Managed Postgres that the PRD named as the reviews database |
| DB driver | **node-postgres (`pg`) 8** | Plain parameterised SQL with a small connection pool |
| Styling | Plain **CSS** (`app/globals.css`) | CSS variables for the yellow and white theme, responsive at 900, 800 and 640 px |
| Fonts | **next/font**: Bricolage Grotesque (headings), Figtree (body) | Self-hosted at build time, no layout shift |
| Images | **next/image** with local photos in `public/food/` | Responsive sizes, lazy loading, preloading the hero image |
| Linting | **ESLint 10** with `eslint-config-next` | Next.js and React rules |
| Hosting | **Vercel** (functions in `cle1`, Cleveland) | Deploys from GitHub; functions sit near the Neon database |

**Next.js features in use**

- `cacheComponents` (Partial Prerendering). Each page sends its static shell at once, and data streams in through `Suspense` boundaries.
- Separate boundaries for the menu and the reviews. If the reviews fail, the menu and ordering still work, as the PRD requires.
- React `cache()` removes duplicate database reads within one request.
- Server actions (`"use server"`) save reviews, and a route handler serves the review pages.
- Security headers are set in `next.config.ts`: `X-Content-Type-Options`, `X-Frame-Options: DENY` and `Referrer-Policy`.

## 5. Architecture

```
Browser
  │  HTML stream (Partial Prerendering) and JSON for "Show more"
  ▼
Next.js on Vercel (Node.js functions, region cle1)
  ├─ Server components ── lib/restaurants.ts, lib/reviews.ts
  ├─ Route handler ────── GET /api/restaurants/[id]/reviews
  └─ Server action ────── submitReview (app/restaurants/[id]/review/actions.ts)
          │  parameterised SQL over TLS (sslmode=verify-full)
          ▼
Neon PostgreSQL (us-east-2)
  tables: users, restaurants, menu_items, delivered_orders, reviews
  view:   restaurant_rating_summary
```

- **Reads.** Pages are server components that query Postgres directly. The browser never talks to the database.
- **"Show more" and sorting.** The client fetches the route handler with a cursor, so the next 10 reviews follow the chosen order.
- **Writes.** The review form posts to a server action. The action:
  1. checks the order belongs to the customer, was delivered, is within 14 days and has no review yet;
  2. runs the automated checks;
  3. saves the review as `published` or `held`.
- **Scores.** Scores come from the `restaurant_rating_summary` view, so they are always current.

## 6. Data model

The schema is in `db/schema.sql`.

| Table / view | Key columns | Notes |
| --- | --- | --- |
| `users` | id, first_name, email | Sample people only, `example.com` emails |
| `restaurants` | id, name, cuisine, area, city, image_url, price_for_two, delivery_minutes | 11 made-up restaurants in Bengaluru |
| `menu_items` | id, restaurant_id, name, description, price, is_available | Menu shown on the restaurant page |
| `delivered_orders` | order_id, user_id, restaurant_id, delivered_at | Decides who can review, and until when |
| `reviews` | id, order_id (unique), user_id, restaurant_id, food_rating, delivery_rating, comment, status, published_at | Ratings 1 to 5. Status is `checking`, `published`, `held` or `removed` |
| `restaurant_rating_summary` (view) | restaurant_id, average, rating_count, star_1 … star_5, customer_count | Published food ratings from the last 12 months |

Each review stores the restaurant's ID, not its name, so renaming a restaurant never breaks its reviews.

## 7. API and server actions

| Endpoint | Purpose |
| --- | --- |
| `GET /api/restaurants/{id}/reviews?sort=newest\|highest&cursor=…` | The next 10 published reviews in the chosen order, and a cursor for the page after. It checks `id`, `sort` and `cursor`, and returns `400` for bad input and `503` if the database is down. |
| Server action `submitReview` | Saves a review for one of the customer's delivered orders. It applies every rule in [section 3](#3-product-rules). It answers with the PRD's messages, such as "Thanks, we're checking your review", "The review period for this order has ended" and "Order not found". |

A public review contains only the review ID, first name, stars, comment and date. User IDs, order IDs, emails and delivery ratings are never sent to the browser.

## 8. Security and privacy

The repository is public, so the PRD's security rules for the coding agent were followed throughout.

- **No secrets in the repo.**
  - `.gitignore` excludes `.env*` (except `.env.example`), `.vercel` and local token files.
  - The database URL is read only from `DATABASE_URL`, with no fallback value.
  - `.env.example` holds placeholders only.
- **Two database roles.**
  - The owner role (`DATABASE_OWNER_URL`) is used only by `npm run db:setup`, on the developer's computer.
  - The app runs as a restricted role that can only read and write its own tables. Only that role's URL is set in Vercel.
- **Server-only database access.**
  - `lib/db.ts` imports `server-only`.
  - No secret uses a `NEXT_PUBLIC_` name.
  - Every connection uses TLS with `sslmode=verify-full`.
- **Input checks on the server.**
  - Stars must be whole numbers from 1 to 5.
  - Comments are 500 characters at most.
  - Sort is only `newest` or `highest`.
  - IDs and cursors are validated.
- **Parameterised SQL everywhere.** No query is built by joining user text.
- **Comments render as plain text**, so code typed into a review can never run.
- **Ownership checks.** For someone else's order the answer is "Order not found".
- **Simple error messages.** Users never see database errors or stack traces.
- **Made-up data only.** All restaurants, people and reviews are fictional. Food photos are from Unsplash.

## 9. Tools and services

| Tool / service | Used for |
| --- | --- |
| **Claude Code** (Anthropic's AI coding agent) | Read the PRD; wrote the code, schema and sample data; tested, deployed and documented the app (see [section 10](#10-how-it-was-built-with-ai)) |
| **GitHub** | Hosts this public repository; every push to `main` triggers a deploy |
| **Vercel** | Hosting, builds, serverless functions, environment variables and HTTPS |
| **Neon** | Serverless PostgreSQL database |
| **Google Docs** | Where the PRD is written and shared |
| **Unsplash** | Food photography (stored locally in `public/food/`) |
| **npm** | Package management; the lock file is committed |
| **Vercel CLI** | Linking the repo to the Vercel project and connecting Git |
| **Headless Chrome** | Screenshots on desktop and phone, used to check the layout before release |

## 10. How it was built with AI

The app was built by **Claude Code**, Anthropic's AI coding agent, from the PRD. The product owner set direction and approved changes. The agent wrote, ran and shipped the code.

1. **PRD to plan.** The agent read the full PRD and turned it into:
   - the screens,
   - the product rules in [section 3](#3-product-rules),
   - the data model,
   - the security rules it had to follow.
2. **Database.** The agent wrote the schema, the rating summary view and made-up sample data for Bengaluru. It also wrote `db/setup.mjs`, which creates the tables and a restricted app role, then writes that role's URL to `.env`.
3. **Code.** The agent wrote the Next.js app: pages, server components, the review server action, the API route and the automated review checks. It read the version-matched Next.js docs in `node_modules/next/dist/docs` before using each API (see `AGENTS.md`).
4. **Checks.** Before each push, the agent ran:
   - `npm run typecheck`, `npm run lint` and `npm run build`;
   - a production server against the real database;
   - screenshots on desktop and phone, checked for layout and overflow;
   - a scan of the staged changes for secrets.
5. **Redesign.** On request, the agent turned the list into a full landing page:
   - brand line, photos, stats and "How it works";
   - cuisine filters and ratings on every card;
   - the yellow and white theme.
6. **Deployment.** The agent linked the repo to the Vercel project, set the framework and region in `vercel.json`, and connected Git so pushes deploy by themselves. It then checked the live pages and API.
7. **Docs.** The agent wrote this README.

Commits made by the agent carry a `Co-Authored-By: Claude` line, so the git history shows which changes were AI-assisted.

## 11. Deployment

- **Host.** Vercel, project `food-delivery-review-app`. The live URL is https://food-delivery-review-app.vercel.app.
- **Continuous deployment.** The project is connected to this GitHub repo. Every push to `main` builds and deploys to production, and other branches get preview URLs.
- **Config.** `vercel.json` sets `"framework": "nextjs"` and `"regions": ["cle1"]`, so functions run close to the Neon database in us-east-2.
- **Environment variables.** Only `DATABASE_URL` (the restricted role) is set, for Production and Preview. `DATABASE_OWNER_URL` is never added to Vercel.
- **Build.** `next build` makes a Partial Prerender shell for the pages and dynamic functions for the API and server action.

## 12. Run it locally

You need Node.js 20 or later and a Neon (or any PostgreSQL) database.

1. `npm install`
2. Copy `.env.example` to `.env` and set `DATABASE_OWNER_URL` to your database's owner connection string.
3. `npm run db:setup` creates the tables, the sample data and a restricted role for the app. It saves that role's `DATABASE_URL` to `.env`.
4. `npm run dev`, then open http://localhost:3000

Run `npm run db:setup` again at any time to give the sample customer new orders to review. It deletes nothing.

Other scripts:

| Script | Does |
| --- | --- |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates route types, then runs `tsc --noEmit` |

**If the database times out locally,** your DNS server may not resolve `*.neon.tech`. Some home routers' DNS servers fail on it. Set your computer's DNS to a public resolver such as 1.1.1.1 or 8.8.8.8.

## 13. Project structure

```
app/
  layout.tsx                      Header, fonts, page shell
  page.tsx                        Landing page: hero, stats, how it works, restaurant list
  globals.css                     Yellow and white theme
  restaurants/[id]/page.tsx       Rating summary, menu, reviews
  restaurants/[id]/review/        Review page, form (client) and server action
  api/restaurants/[id]/reviews/   GET route for "Show more" and sorting
  error.tsx, not-found.tsx        Error and 404 pages
components/
  restaurant-browser.tsx          Cuisine filters and restaurant cards (client)
  review-list.tsx                 Sortable, paginated review list (client)
  stars.tsx                       Accessible star display
lib/
  db.ts                           Postgres pool (server only, TLS)
  restaurants.ts                  Restaurant list, page and menu queries
  reviews.ts                      Rating summary, review pages, eligibility
  review-checks.ts                Automated moderation checks
  customer.ts                     The sample customer (no sign-in yet)
  format.ts, types.ts             Formatting helpers and shared types
db/
  schema.sql                      Tables and the rating summary view
  sample-data.mjs                 Made-up restaurants, menus, people, orders, reviews
  setup.mjs                       Creates everything, plus the restricted app role
public/food/                      Food photos
vercel.json, next.config.ts       Deployment and security headers
```

## 14. Not built yet

The PRD covers the full customer journey. This first build covers browsing, reading and writing reviews. Still to come:

- **Accounts.**
  - Sign-in. For now, every review is written by one sample customer, set in `lib/customer.ts`.
  - Account deletion that keeps reviews as "Former customer".
- **Ordering.** Cart, checkout, payment and order tracking.
- **Moderation and reporting.**
  - A moderation screen for held reviews. Held reviews are saved but not yet decided.
  - Reporting a review.
  - A "My reviews" page with each review's status.
- **Follow-up.**
  - The review prompt after delivery.
  - Support for one- and two-star meals.
- **Running at scale.**
  - Request rate limits.
  - A cache in front of the reviews.
  - Analytics events.
  - The A/B experiment.
