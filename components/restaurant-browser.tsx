"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { colourClass, formatPrice } from "@/lib/format";
import { MIN_RATINGS_FOR_SCORE, type RestaurantListItem } from "@/lib/types";
import { Stars } from "./stars";

const ALL = "All";

export function RestaurantBrowser({ restaurants }: { restaurants: RestaurantListItem[] }) {
  const [cuisine, setCuisine] = useState(ALL);
  const cuisines = [ALL, ...new Set(restaurants.map((r) => r.cuisine))];
  const shown = cuisine === ALL ? restaurants : restaurants.filter((r) => r.cuisine === cuisine);

  return (
    <>
      <div className="chips" role="group" aria-label="Filter by cuisine">
        {cuisines.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={c === cuisine}
            onClick={() => setCuisine(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <p className="result-count" aria-live="polite">
        {shown.length} {shown.length === 1 ? "restaurant" : "restaurants"}
        {cuisine === ALL ? ", highest rated first" : ` serving ${cuisine}`}
      </p>
      <ol className="cards">
        {shown.map((r, index) => (
          <li key={r.id}>
            <Link href={`/restaurants/${r.id}`} className={`card ${colourClass(r.id)}`}>
              <div className="card-media">
                <Image
                  src={r.imageUrl}
                  alt=""
                  width={800}
                  height={500}
                  sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 380px"
                  preload={index < 3}
                />
                <span className="card-tag">{r.cuisine}</span>
              </div>
              <div className="card-body">
                <h3>{r.name}</h3>
                <p className="card-area">{r.area}</p>
                <Rating average={r.average} count={r.ratingCount} />
                <p className="card-facts">
                  <span>🛵 {r.deliveryMinutes} min</span>
                  <span>{formatPrice(r.priceForTwo)} for two</span>
                </p>
                <span className="card-cta" aria-hidden>
                  See menu and reviews →
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}

function Rating({ average, count }: { average: number | null; count: number }) {
  return (
    <div className="card-rating">
      {average !== null ? (
        <p className="rating-line">
          <strong className="rating-pill">★ {average.toFixed(1)}</strong>
          <Stars value={average} />
          <span className="rating-count">
            {count} {count === 1 ? "rating" : "ratings"}
          </span>
        </p>
      ) : (
        <p className="rating-line">
          <strong className="rating-pill new">New</strong>
          <span className="rating-count">
            {count === 0
              ? "No ratings yet"
              : `${count} of ${MIN_RATINGS_FOR_SCORE} ratings needed for a score`}
          </span>
        </p>
      )}
      <p className="rating-hint">For full reviews, check out the restaurant page.</p>
    </div>
  );
}
