CREATE TABLE IF NOT EXISTS users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS restaurants (
  id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name              text NOT NULL,
  cuisine           text NOT NULL,
  area              text NOT NULL,
  city              text NOT NULL,
  image_url         text NOT NULL,
  price_for_two     integer NOT NULL CHECK (price_for_two > 0),
  delivery_minutes  integer NOT NULL CHECK (delivery_minutes > 0),
  is_open           boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS menu_items (
  id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  restaurant_id  integer NOT NULL REFERENCES restaurants (id),
  name           text NOT NULL,
  description    text NOT NULL DEFAULT '',
  price          integer NOT NULL CHECK (price > 0),
  is_available   boolean NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS menu_items_restaurant ON menu_items (restaurant_id);

CREATE TABLE IF NOT EXISTS delivered_orders (
  order_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users (id),
  restaurant_id  integer NOT NULL REFERENCES restaurants (id),
  delivered_at   timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS delivered_orders_customer
  ON delivered_orders (user_id, restaurant_id, delivered_at DESC);

-- user_id and order_id are nullable so they can be cleared if an account is deleted.
CREATE TABLE IF NOT EXISTS reviews (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         uuid UNIQUE REFERENCES delivered_orders (order_id),
  user_id          uuid REFERENCES users (id),
  restaurant_id    integer NOT NULL REFERENCES restaurants (id),
  food_rating      smallint NOT NULL CHECK (food_rating BETWEEN 1 AND 5),
  delivery_rating  smallint CHECK (delivery_rating BETWEEN 1 AND 5),
  comment          text CHECK (char_length(comment) <= 500),
  status           text NOT NULL DEFAULT 'checking'
                   CHECK (status IN ('checking', 'published', 'held', 'removed')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  published_at     timestamptz,
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS reviews_newest
  ON reviews (restaurant_id, published_at DESC, id DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS reviews_highest
  ON reviews (restaurant_id, food_rating DESC, published_at DESC, id DESC) WHERE status = 'published';

-- A view, so the 12-month window is always exact and needs no daily refresh job.
CREATE OR REPLACE VIEW restaurant_rating_summary AS
SELECT
  restaurant_id,
  round(avg(food_rating), 1)                       AS average,
  count(*)::int                                    AS rating_count,
  (count(*) FILTER (WHERE food_rating = 1))::int   AS star_1,
  (count(*) FILTER (WHERE food_rating = 2))::int   AS star_2,
  (count(*) FILTER (WHERE food_rating = 3))::int   AS star_3,
  (count(*) FILTER (WHERE food_rating = 4))::int   AS star_4,
  (count(*) FILTER (WHERE food_rating = 5))::int   AS star_5,
  count(DISTINCT user_id)::int                     AS customer_count
FROM reviews
WHERE status = 'published' AND published_at > now() - interval '12 months'
GROUP BY restaurant_id;
