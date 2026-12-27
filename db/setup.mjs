// Creates the tables, the restricted app role and the sample data in Neon.
// Safe to run again: it never deletes anything, and it gives the sample
// customer a fresh order wherever they have none left to review.
import { randomBytes } from "node:crypto";
import { appendFile, readFile } from "node:fs/promises";
import pg from "pg";
import { SAMPLE_CUSTOMER, comments, restaurants, reviewers } from "./sample-data.mjs";

const APP_ROLE = "review_app";
const ENV_FILE = new URL("../.env", import.meta.url);

function secureUrl(name) {
  const url = new URL(process.env[name]);
  if (!["require", "verify-full"].includes(url.searchParams.get("sslmode"))) {
    throw new Error(`${name} must include sslmode=require`);
  }
  url.searchParams.set("sslmode", "verify-full");
  return url;
}

async function createAppRole(db, ownerUrl) {
  if (process.env.DATABASE_URL) {
    const role = decodeURIComponent(secureUrl("DATABASE_URL").username);
    if (role === decodeURIComponent(ownerUrl.username)) {
      throw new Error("DATABASE_URL uses the owner role. Remove it from .env and run this again.");
    }
    return { role };
  }
  const password = randomBytes(24).toString("base64url");
  const { rowCount } = await db.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [APP_ROLE]);
  await db.query(
    `${rowCount ? "ALTER" : "CREATE"} ROLE ${APP_ROLE} WITH LOGIN PASSWORD ${pg.escapeLiteral(password)}`,
  );
  const appUrl = new URL(process.env.DATABASE_OWNER_URL);
  appUrl.username = APP_ROLE;
  appUrl.password = password;
  return { role: APP_ROLE, newUrl: appUrl.toString() };
}

async function grant(db, role) {
  const name = pg.escapeIdentifier(role);
  await db.query(`GRANT USAGE ON SCHEMA public TO ${name}`);
  await db.query(
    `GRANT SELECT ON users, restaurants, menu_items, delivered_orders, reviews, restaurant_rating_summary TO ${name}`,
  );
  await db.query(`GRANT INSERT ON reviews TO ${name}`);
}

async function addSampleData(db) {
  await db.query(
    "INSERT INTO users (id, first_name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING",
    [SAMPLE_CUSTOMER.id, SAMPLE_CUSTOMER.firstName],
  );
  const { rowCount } = await db.query("SELECT 1 FROM restaurants LIMIT 1");
  if (rowCount) return false;

  const { rows: users } = await db.query(
    "INSERT INTO users (first_name) SELECT unnest($1::text[]) RETURNING id",
    [reviewers],
  );
  const reviews = [];
  for (const [r, item] of restaurants.entries()) {
    const { rows } = await db.query(
      `INSERT INTO restaurants (name, cuisine, area, city, image_url, price_for_two, delivery_minutes)
       VALUES ($1, $2, $3, 'Bengaluru', $4, $5, $6) RETURNING id`,
      [item.name, item.cuisine, item.area, `/food/${item.image}.jpg`, item.price, item.minutes],
    );
    const restaurantId = rows[0].id;
    for (const [name, description, price] of item.menu) {
      await db.query(
        "INSERT INTO menu_items (restaurant_id, name, description, price) VALUES ($1, $2, $3, $4)",
        [restaurantId, name, description, price],
      );
    }
    const stars = item.ratings.flatMap((n, i) =>
      Array.from({ length: n }, (_, k) => ({ stars: 5 - i, comment: comments[5 - i][k] ?? null })),
    );
    for (const [k, review] of stars.entries()) {
      const spread = (k * 0.618034 + r * 0.13) % 1;
      reviews.push({
        user_id: users[(k * 5 + r) % users.length].id,
        restaurant_id: restaurantId,
        food_rating: review.stars,
        comment: review.comment,
        hours_ago: Math.round(20 + spread * 200 * 24),
      });
    }
  }
  await db.query(
    `WITH input AS (
       SELECT gen_random_uuid() AS order_id, x.*
       FROM jsonb_to_recordset($1::jsonb)
         AS x(user_id uuid, restaurant_id int, food_rating int, comment text, hours_ago int)
     ), placed AS (
       INSERT INTO delivered_orders (order_id, user_id, restaurant_id, delivered_at)
       SELECT order_id, user_id, restaurant_id, now() - make_interval(hours => hours_ago + 3) FROM input
     )
     INSERT INTO reviews (order_id, user_id, restaurant_id, food_rating, comment, status, created_at, published_at)
     SELECT order_id, user_id, restaurant_id, food_rating, comment, 'published',
            now() - make_interval(hours => hours_ago), now() - make_interval(hours => hours_ago)
     FROM input`,
    [JSON.stringify(reviews)],
  );
  return true;
}

async function addOrdersToReview(db) {
  const { rowCount } = await db.query(
    `INSERT INTO delivered_orders (user_id, restaurant_id, delivered_at)
     SELECT $1, r.id, now() - interval '2 hours' FROM restaurants r
     WHERE NOT EXISTS (
       SELECT 1 FROM delivered_orders o LEFT JOIN reviews v ON v.order_id = o.order_id
       WHERE o.user_id = $1 AND o.restaurant_id = r.id AND v.id IS NULL
         AND o.delivered_at > now() - interval '14 days')`,
    [SAMPLE_CUSTOMER.id],
  );
  return rowCount;
}

async function main() {
  if (!process.env.DATABASE_OWNER_URL) {
    throw new Error("Add DATABASE_OWNER_URL to .env first. See .env.example.");
  }
  const ownerUrl = secureUrl("DATABASE_OWNER_URL");
  const db = new pg.Client({ connectionString: ownerUrl.toString() });
  await db.connect();
  try {
    await db.query("BEGIN");
    await db.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
    const app = await createAppRole(db, ownerUrl);
    await grant(db, app.role);
    const seeded = await addSampleData(db);
    const orders = await addOrdersToReview(db);
    await db.query("COMMIT");
    if (app.newUrl) await appendFile(ENV_FILE, `\nDATABASE_URL="${app.newUrl}"\n`);
    console.log("Tables are ready.");
    console.log(seeded ? "Sample restaurants and reviews added." : "Restaurants already exist, left as they are.");
    console.log(`Added ${orders} sample orders to review.`);
    if (app.newUrl) console.log("Created the restricted app role and saved DATABASE_URL to .env.");
  } catch (error) {
    await db.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  // The message only: the full error object can carry connection details.
  console.error(`Setup failed: ${error.code === "ERR_INVALID_URL" ? "a database URL in .env is not valid" : error.message}`);
  process.exitCode = 1;
});
