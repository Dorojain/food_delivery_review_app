"use client";

import { useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import type { ReviewPage, Sort } from "@/lib/types";
import { Stars } from "./stars";

export function ReviewList({ restaurantId, firstPage }: { restaurantId: number; firstPage: ReviewPage }) {
  const [sort, setSort] = useState<Sort>("newest");
  const [page, setPage] = useState(firstPage);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  async function load(nextSort: Sort, cursor: string | null) {
    const request = ++latest.current;
    setBusy(true);
    setFailed(false);
    try {
      const search = new URLSearchParams({ sort: nextSort });
      if (cursor) search.set("cursor", cursor);
      const response = await fetch(`/api/restaurants/${restaurantId}/reviews?${search}`);
      if (!response.ok) throw new Error("Request failed");
      const next: ReviewPage = await response.json();
      // Ignore an answer that a newer request has replaced.
      if (request !== latest.current) return;
      setSort(nextSort);
      setPage((current) => (cursor ? { ...next, reviews: [...current.reviews, ...next.reviews] } : next));
    } catch {
      if (request === latest.current) setFailed(true);
    } finally {
      if (request === latest.current) setBusy(false);
    }
  }

  if (page.reviews.length === 0) {
    return (
      <>
        <h2 id="reviews">Reviews</h2>
        <p className="notice">No reviews yet. The first one will show up here.</p>
      </>
    );
  }
  return (
    <>
      <div className="reviews-head">
        <h2 id="reviews">Reviews</h2>
        <label>
          Sort by{" "}
          <select value={sort} onChange={(e) => load(e.target.value as Sort, null)}>
            <option value="newest">Newest</option>
            <option value="highest">Highest rating</option>
          </select>
        </label>
      </div>
      <ul className="reviews" aria-busy={busy}>
        {page.reviews.map((review) => (
          <li key={review.id}>
            <div className="review-top">
              <h3>{review.firstName}</h3>
              <span>Verified order</span>
            </div>
            <div className="review-top">
              <Stars value={review.stars} />
              <time dateTime={review.publishedAt}>{formatDate(review.publishedAt)}</time>
            </div>
            {review.comment && <p>{review.comment}</p>}
          </li>
        ))}
      </ul>
      {failed && (
        <p className="form-error" role="alert">
          We couldn’t load those reviews. Please try again.
        </p>
      )}
      {page.nextCursor && (
        <button className="button secondary" disabled={busy} onClick={() => load(sort, page.nextCursor)}>
          {busy ? "Loading…" : "Show more reviews"}
        </button>
      )}
    </>
  );
}
