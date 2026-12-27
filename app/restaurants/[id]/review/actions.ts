"use server";

import { revalidatePath } from "next/cache";
import { getCurrentCustomerId } from "@/lib/customer";
import { logError, query } from "@/lib/db";
import { shouldHold } from "@/lib/review-checks";
import { isUuid } from "@/lib/reviews";
import { MAX_COMMENT_LENGTH } from "@/lib/types";

export type SubmitResult =
  | { ok: true; status: "published" | "held" }
  | { ok: false; message: string };

const fail = (message: string): SubmitResult => ({ ok: false, message });
const isRating = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;

// Callable by anyone with a direct request, so nothing in `input` is trusted.
export async function submitReview(input: {
  orderId: string;
  foodRating: number;
  deliveryRating: number | null;
  comment: string;
}): Promise<SubmitResult> {
  const { orderId, foodRating, deliveryRating, comment: rawComment } = input ?? {};
  if (!isUuid(orderId)) return fail("Order not found");
  if (!isRating(foodRating)) return fail("Choose 1 to 5 stars for the food");
  if (deliveryRating !== null && !isRating(deliveryRating)) {
    return fail("Choose 1 to 5 stars for the delivery, or leave it blank");
  }
  if (typeof rawComment !== "string") return fail("Please try again");
  const comment = rawComment.replaceAll("\0", "").replace(/\r\n/g, "\n").trim() || null;
  if (comment && [...comment].length > MAX_COMMENT_LENGTH) {
    return fail(`Keep your comment to ${MAX_COMMENT_LENGTH} characters`);
  }

  const customerId = getCurrentCustomerId();
  try {
    const { rows } = await query<{ restaurantId: number; delivered: boolean; inTime: boolean; reviewed: boolean }>(
      `SELECT o.restaurant_id AS "restaurantId",
              o.delivered_at <= now() AS delivered,
              o.delivered_at > now() - interval '14 days' AS "inTime",
              EXISTS (SELECT 1 FROM reviews v WHERE v.order_id = o.order_id) AS reviewed
       FROM delivered_orders o WHERE o.order_id = $1 AND o.user_id = $2`,
      [orderId, customerId],
    );
    const order = rows[0];
    if (!order) return fail("Order not found");
    if (order.reviewed) return fail("You’ve already reviewed this order");
    if (!order.delivered) return fail("You can review this once it’s delivered");
    if (!order.inTime) return fail("The review period for this order has ended");

    const hold = await shouldHold(comment).catch((error) => {
      logError("Review checks failed, holding the review:", error);
      return true;
    });
    const status = hold ? "held" : "published";
    const { rowCount } = await query(
      `INSERT INTO reviews
         (order_id, user_id, restaurant_id, food_rating, delivery_rating, comment, status, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CASE WHEN $7 = 'published' THEN now() END)
       ON CONFLICT (order_id) DO NOTHING`,
      [orderId, customerId, order.restaurantId, foodRating, deliveryRating, comment, status],
    );
    if (!rowCount) return fail("You’ve already reviewed this order");

    revalidatePath("/");
    revalidatePath(`/restaurants/${order.restaurantId}`);
    return { ok: true, status };
  } catch (error) {
    logError("Saving a review failed:", error);
    return fail("We couldn’t save your review. Please try again");
  }
}
