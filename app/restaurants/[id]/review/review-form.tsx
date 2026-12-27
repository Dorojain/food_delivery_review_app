"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode, type SubmitEvent } from "react";
import { MAX_COMMENT_LENGTH } from "@/lib/types";
import { submitReview } from "./actions";

const WORDS = ["", "Awful", "Poor", "Okay", "Good", "Excellent"];

export function ReviewForm({
  orderId,
  restaurantId,
  children,
}: {
  orderId: string | null;
  restaurantId: number;
  /** Shown when there is no order to review. */
  children: ReactNode;
}) {
  const [food, setFood] = useState(0);
  const [delivery, setDelivery] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<"published" | "held" | null>(null);
  const [pending, startTransition] = useTransition();
  const length = [...comment].length;

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!orderId) return;
    if (!food) return setError("Choose 1 to 5 stars for the food");
    if (length > MAX_COMMENT_LENGTH) return setError(`Keep your comment to ${MAX_COMMENT_LENGTH} characters`);
    setError("");
    startTransition(async () => {
      try {
        const result = await submitReview({ orderId, foodRating: food, deliveryRating: delivery || null, comment });
        if (result.ok) setDone(result.status);
        else setError(result.message);
      } catch {
        setError("We couldn’t send your review. Please try again");
      }
    });
  }

  if (done) {
    return (
      <div className="notice" role="status">
        <h2>{done === "published" ? "Thanks, your review is live" : "Thanks, we’re checking your review"}</h2>
        <p>
          {done === "published"
            ? "It now helps the next person choose."
            : "It will appear on the restaurant page once it’s approved."}
        </p>
        <Link className="button" href={`/restaurants/${restaurantId}`}>
          See all reviews
        </Link>
      </div>
    );
  }

  if (!orderId) return children;

  return (
    <form className="review-form" onSubmit={submit} noValidate>
      <StarPicker legend="Food" name="food" value={food} onChange={(n) => { setFood(n); setError(""); }} />
      <StarPicker legend="Delivery (optional)" name="delivery" value={delivery} onChange={setDelivery} small />
      <div className="field">
        <label htmlFor="comment">Tell others about the food (optional)</label>
        <textarea
          id="comment"
          rows={5}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          aria-describedby="comment-help"
        />
        <p id="comment-help" className={length > MAX_COMMENT_LENGTH ? "form-error" : "help"}>
          {length} of {MAX_COMMENT_LENGTH} characters. Your first name is shown with your review, and you can’t edit it
          later.
        </p>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={pending}>
        {pending ? "Submitting…" : "Submit review"}
      </button>
    </form>
  );
}

function StarPicker({
  legend,
  name,
  value,
  onChange,
  small = false,
}: {
  legend: string;
  name: string;
  value: number;
  onChange: (value: number) => void;
  small?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className={small ? "picker small" : "picker"} onMouseLeave={() => setHover(0)}>
      <legend>{legend}</legend>
      <div className="picker-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= shown ? "on" : undefined} onMouseEnter={() => setHover(n)}>
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="sr-only"
            />
            <span aria-hidden>★</span>
            <span className="sr-only">
              {n} {n === 1 ? "star" : "stars"}, {WORDS[n]}
            </span>
          </label>
        ))}
        <span className="picker-word" aria-hidden>
          {WORDS[shown]}
        </span>
      </div>
    </fieldset>
  );
}
