import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewList } from "@/components/review-list";
import { Stars } from "@/components/stars";
import { getCurrentCustomerId } from "@/lib/customer";
import { logError } from "@/lib/db";
import { colourClass, formatPrice } from "@/lib/format";
import { getMenu, getRestaurant, parseRestaurantId } from "@/lib/restaurants";
import { getOrderState, getRatingSummary, listReviews } from "@/lib/reviews";
import { MIN_RATINGS_FOR_SCORE } from "@/lib/types";

type Props = PageProps<"/restaurants/[id]">;

export const metadata: Metadata = { title: "Menu and reviews" };

export default function RestaurantPage({ params }: Props) {
  return (
    <main className="page">
      <Link href="/" className="back">
        All restaurants
      </Link>
      <Suspense fallback={<div className="skeleton tall tint-0" role="status" aria-label="Loading restaurant" />}>
        <Restaurant params={params} />
      </Suspense>
    </main>
  );
}

async function Restaurant({ params }: Pick<Props, "params">) {
  const id = parseRestaurantId((await params).id);
  const restaurant = id === null ? null : await getRestaurant(id);
  if (!restaurant) notFound();

  return (
    <div className={colourClass(restaurant.id)}>
      <section className="banner">
        <div className="banner-text">
          <h1>{restaurant.name}</h1>
          <p>
            {restaurant.cuisine}, {restaurant.area}
          </p>
          <p className="card-facts">
            <span>{restaurant.deliveryMinutes} min</span>
            <span>{formatPrice(restaurant.priceForTwo)} for two</span>
          </p>
        </div>
        <Image src={restaurant.imageUrl} alt="" width={800} height={500} sizes="(max-width: 800px) 100vw, 560px" preload />
      </section>
      {/* Separate boundaries, so slow or failing reviews never block the menu. */}
      <Suspense fallback={<div className="skeleton summary-skeleton" role="status" aria-label="Loading rating" />}>
        <Summary restaurantId={restaurant.id} />
      </Suspense>
      <div className="columns">
        <section aria-labelledby="menu">
          <h2 id="menu">Menu</h2>
          <Suspense fallback={<div className="skeleton tall" role="status" aria-label="Loading menu" />}>
            <Menu restaurantId={restaurant.id} />
          </Suspense>
        </section>
        <section aria-labelledby="reviews">
          <Suspense fallback={<div className="skeleton tall" role="status" aria-label="Loading reviews" />}>
            <Reviews restaurantId={restaurant.id} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

async function Summary({ restaurantId }: { restaurantId: number }) {
  const data = await Promise.all([
    getRatingSummary(restaurantId),
    getOrderState(getCurrentCustomerId(), restaurantId),
  ]).catch((error) => {
    logError("Loading the rating failed:", error);
    return null;
  });
  if (!data) return null; // The review section below says reviews are unavailable.
  const [summary, order] = data;

  return (
    <section className="summary" aria-label="Overall rating">
      {summary.count >= MIN_RATINGS_FOR_SCORE ? (
        <>
          <div className="score">
            <strong>{summary.average.toFixed(1)}</strong>
            <Stars value={summary.average} />
            <span>{summary.count} ratings</span>
          </div>
          <dl className="spread">
            {summary.spread.map(({ stars, count }) => (
              <div key={stars}>
                <dt>
                  {stars}
                  <span className="sr-only"> stars</span>
                </dt>
                <dd>
                  <span className="bar">
                    <span style={{ width: `${(count / summary.count) * 100}%` }} />
                  </span>
                  <span className="bar-count">{count}</span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <div className="score">
          <p className="no-score">Not enough ratings yet</p>
          <span>A score appears after {MIN_RATINGS_FOR_SCORE} ratings.</span>
        </div>
      )}
      {order.state === "ready" && (
        <Link className="button" href={`/restaurants/${restaurantId}/review`}>
          Rate your order
        </Link>
      )}
    </section>
  );
}

async function Menu({ restaurantId }: { restaurantId: number }) {
  const items = await getMenu(restaurantId);
  if (items.length === 0) return <p className="notice">This menu isn’t available yet.</p>;
  return (
    <ul className="menu">
      {items.map((item) => (
        <li key={item.id} className={item.isAvailable ? undefined : "sold-out"}>
          <div>
            <h3>{item.name}</h3>
            <p>{item.isAvailable ? item.description : "Sold out today"}</p>
          </div>
          <span className="price">{formatPrice(item.price)}</span>
        </li>
      ))}
    </ul>
  );
}

async function Reviews({ restaurantId }: { restaurantId: number }) {
  const page = await listReviews(restaurantId, "newest").catch((error) => {
    logError("Loading reviews failed:", error);
    return null;
  });
  if (!page) {
    return (
      <>
        <h2 id="reviews">Reviews</h2>
        <p className="notice">Reviews unavailable</p>
      </>
    );
  }
  // The key resets the list when a new review arrives.
  return <ReviewList key={page.reviews[0]?.id ?? "empty"} restaurantId={restaurantId} firstPage={page} />;
}
