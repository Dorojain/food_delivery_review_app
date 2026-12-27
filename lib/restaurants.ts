import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { query } from "./db";
import { MIN_RATINGS_FOR_SCORE, type MenuItem, type RestaurantCard, type RestaurantListItem } from "./types";

const CARD_COLUMNS = `r.id, r.name, r.cuisine, r.area, r.image_url AS "imageUrl",
  r.price_for_two AS "priceForTwo", r.delivery_minutes AS "deliveryMinutes"`;

export function parseRestaurantId(value: string): number | null {
  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

/**
 * Highest rated first, with each restaurant's overall rating.
 * A score is only shown, and only counts for the order, after MIN_RATINGS_FOR_SCORE ratings.
 * Cached per request, so the hero stats and the list share one query.
 */
export const listRestaurants = cache(async (): Promise<RestaurantListItem[]> => {
  await connection();
  const { rows } = await query<RestaurantCard & { average: string | null; ratingCount: number | null }>(
    `SELECT ${CARD_COLUMNS},
            CASE WHEN s.rating_count >= $1 THEN s.average END AS average,
            COALESCE(s.rating_count, 0)::int AS "ratingCount"
     FROM restaurants r
     LEFT JOIN restaurant_rating_summary s ON s.restaurant_id = r.id
     WHERE r.is_open
     ORDER BY CASE WHEN s.rating_count >= $1 THEN s.average END DESC NULLS LAST,
              s.rating_count DESC NULLS LAST, r.delivery_minutes, r.id`,
    [MIN_RATINGS_FOR_SCORE],
  );
  // Postgres returns numeric as a string.
  return rows.map((r) => ({
    ...r,
    average: r.average === null ? null : Number(r.average),
    ratingCount: Number(r.ratingCount ?? 0),
  }));
});

export const getRestaurant = cache(async (id: number): Promise<RestaurantCard | null> => {
  await connection();
  const { rows } = await query<RestaurantCard>(
    `SELECT ${CARD_COLUMNS} FROM restaurants r WHERE r.id = $1`,
    [id],
  );
  return rows[0] ?? null;
});

export async function getMenu(restaurantId: number): Promise<MenuItem[]> {
  await connection();
  const { rows } = await query<MenuItem>(
    `SELECT id, name, description, price, is_available AS "isAvailable"
     FROM menu_items WHERE restaurant_id = $1 ORDER BY id`,
    [restaurantId],
  );
  return rows;
}
