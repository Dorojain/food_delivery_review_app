import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Stars } from "@/components/stars";
import { getCurrentCustomerId } from "@/lib/customer";
import { colourClass, formatDate } from "@/lib/format";
import { getRestaurant, parseRestaurantId } from "@/lib/restaurants";
import { getOrderState, type OrderState } from "@/lib/reviews";
import { ReviewForm } from "./review-form";

type Props = PageProps<"/restaurants/[id]/review">;

export const metadata: Metadata = { title: "Rate your order" };

export default function ReviewPage({ params }: Props) {
  return (
    <main className="page narrow">
      <Suspense fallback={<div className="skeleton tall tint-1" role="status" aria-label="Loading your order" />}>
        <Review params={params} />
      </Suspense>
    </main>
  );
}

async function Review({ params }: Pick<Props, "params">) {
  const id = parseRestaurantId((await params).id);
  const restaurant = id === null ? null : await getRestaurant(id);
  if (!restaurant) notFound();
  const order = await getOrderState(getCurrentCustomerId(), restaurant.id);

  return (
    <div className={colourClass(restaurant.id)}>
      <Link href={`/restaurants/${restaurant.id}`} className="back">
        Back to {restaurant.name}
      </Link>
      <section className="review-banner">
        <h1>How was {restaurant.name}?</h1>
        {order.state === "ready" && <p>Your order was delivered on {formatDate(order.deliveredAt)}.</p>}
      </section>
      {/* Always mounted: submitting refreshes this page, and the form must survive to say thanks. */}
      <ReviewForm orderId={order.state === "ready" ? order.orderId : null} restaurantId={restaurant.id}>
        {order.state !== "ready" && <NoReview order={order} />}
      </ReviewForm>
    </div>
  );
}

const STATUS: Record<string, string> = {
  published: "Your review is live.",
  checking: "We’re checking your review.",
  held: "We’re checking your review.",
  removed: "Your review was removed by a moderator.",
};

function NoReview({ order }: { order: Exclude<OrderState, { state: "ready" }> }) {
  if (order.state === "reviewed") {
    return (
      <div className="notice" role="status">
        <h2>You’ve already reviewed this order</h2>
        <Stars value={order.stars} />
        {order.comment && <p className="own-comment">{order.comment}</p>}
        <p>{STATUS[order.status]}</p>
      </div>
    );
  }
  return (
    <div className="notice">
      <h2>{order.state === "expired" ? "The review period for this order has ended" : "Nothing to review yet"}</h2>
      <p>
        {order.state === "expired"
          ? "Reviews are open for 14 days after delivery."
          : "You can review an order from here once it’s delivered."}
      </p>
    </div>
  );
}
