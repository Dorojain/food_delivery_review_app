import "server-only";
import { connection } from "next/server";
import { query } from "./db";
import { REVIEWS_PER_PAGE, type RatingSummary, type ReviewPage, type Sort } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

export async function getRatingSummary(restaurantId: number): Promise<RatingSummary> {
  await connection();
  const { rows } = await query<Record<string, string | number>>(
    "SELECT * FROM restaurant_rating_summary WHERE restaurant_id = $1",
    [restaurantId],
  );
  const row = rows[0];
  return {
    average: Number(row?.average ?? 0),
    count: Number(row?.rating_count ?? 0),
    spread: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: Number(row?.[`star_${stars}`] ?? 0) })),
  };
}

// Fixed SQL for each sort order. The cursor is the ID of the last review shown.
const PAGE_SQL: Record<Sort, { after: string; order: string }> = {
  newest: {
    after: `(v.published_at, v.id) < (SELECT published_at, id FROM reviews WHERE id = $2 AND restaurant_id = $1)`,
    order: "v.published_at DESC, v.id DESC",
  },
  highest: {
    after: `(v.food_rating, v.published_at, v.id) < (SELECT food_rating, published_at, id FROM reviews WHERE id = $2 AND restaurant_id = $1)`,
    order: "v.food_rating DESC, v.published_at DESC, v.id DESC",
  },
};

export async function listReviews(
  restaurantId: number,
  sort: Sort,
  cursor: string | null = null,
): Promise<ReviewPage> {
  await connection();
  const sql = PAGE_SQL[sort];
  const { rows } = await query<{
    id: string;
    firstName: string;
    stars: number;
    comment: string | null;
    publishedAt: Date;
  }>(
    `SELECT v.id, COALESCE(u.first_name, 'Former customer') AS "firstName",
            v.food_rating AS stars, v.comment, v.published_at AS "publishedAt"
     FROM reviews v LEFT JOIN users u ON u.id = v.user_id
     WHERE v.restaurant_id = $1 AND v.status = 'published'
       AND ($2::uuid IS NULL OR ${sql.after})
     ORDER BY ${sql.order}
     LIMIT $3`,
    [restaurantId, cursor, REVIEWS_PER_PAGE + 1],
  );
  const reviews = rows
    .slice(0, REVIEWS_PER_PAGE)
    .map((row) => ({ ...row, publishedAt: row.publishedAt.toISOString() }));
  return {
    reviews,
    nextCursor: rows.length > REVIEWS_PER_PAGE ? reviews[reviews.length - 1].id : null,
  };
}

export type OrderState =
  | { state: "ready"; orderId: string; deliveredAt: string }
  | { state: "reviewed"; stars: number; comment: string | null; status: string }
  | { state: "expired" }
  | { state: "none" };

/** The customer's order to review here: the newest open one, else why there is none. */
export async function getOrderState(customerId: string, restaurantId: number): Promise<OrderState> {
  await connection();
  const { rows } = await query<{
    orderId: string;
    deliveredAt: Date;
    inTime: boolean;
    status: string | null;
    stars: number | null;
    comment: string | null;
  }>(
    `SELECT o.order_id AS "orderId", o.delivered_at AS "deliveredAt",
            o.delivered_at > now() - interval '14 days' AS "inTime",
            v.status, v.food_rating AS stars, v.comment
     FROM delivered_orders o LEFT JOIN reviews v ON v.order_id = o.order_id
     WHERE o.user_id = $1 AND o.restaurant_id = $2 AND o.delivered_at <= now()
     ORDER BY (v.id IS NULL AND o.delivered_at > now() - interval '14 days') DESC, o.delivered_at DESC
     LIMIT 1`,
    [customerId, restaurantId],
  );
  const order = rows[0];
  if (!order) return { state: "none" };
  if (order.status !== null) {
    return { state: "reviewed", stars: order.stars!, comment: order.comment, status: order.status };
  }
  if (!order.inTime) return { state: "expired" };
  return { state: "ready", orderId: order.orderId, deliveredAt: order.deliveredAt.toISOString() };
}
