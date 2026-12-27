export const REVIEWS_PER_PAGE = 10;
export const MIN_RATINGS_FOR_SCORE = 10;
export const MAX_COMMENT_LENGTH = 500;

export type Sort = "newest" | "highest";

export type RestaurantCard = {
  id: number;
  name: string;
  cuisine: string;
  area: string;
  imageUrl: string;
  priceForTwo: number;
  deliveryMinutes: number;
};

/** A restaurant card on the list page, with its overall rating. */
export type RestaurantListItem = RestaurantCard & {
  /** Null until the restaurant has MIN_RATINGS_FOR_SCORE ratings. */
  average: number | null;
  ratingCount: number;
};

export type MenuItem = {
  id: number;
  name: string;
  description: string;
  price: number;
  isAvailable: boolean;
};

export type RatingSummary = {
  average: number;
  count: number;
  /** Ratings per star, from 5 stars down to 1. */
  spread: { stars: number; count: number }[];
};

/** Everything the public may see about a review, and nothing more. */
export type PublicReview = {
  id: string;
  firstName: string;
  stars: number;
  comment: string | null;
  publishedAt: string;
};

export type ReviewPage = { reviews: PublicReview[]; nextCursor: string | null };
