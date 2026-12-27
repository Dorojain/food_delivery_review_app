import Image from "next/image";
import { Suspense } from "react";
import { RestaurantBrowser } from "@/components/restaurant-browser";
import { listRestaurants } from "@/lib/restaurants";

export default function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Food delivery across Bengaluru</p>
            <h1 id="hero-title">
              Good food, <span className="highlight">honestly</span> rated.
            </h1>
            <p className="hero-lead">
              Tiffin Trail brings the city’s favourite kitchens to your door. Every star you see comes from a
              customer whose order was actually delivered, so you always know what’s worth ordering.
            </p>
            <div className="hero-actions">
              <a className="button" href="#restaurants">
                Browse restaurants
              </a>
              <a className="button ghost" href="#how-it-works">
                How ratings work
              </a>
            </div>
          </div>
          <div className="hero-art" aria-hidden>
            <div className="hero-photo one">
              <Image src="/food/biryani.jpg" alt="" width={800} height={500} sizes="(max-width: 900px) 60vw, 340px" preload />
            </div>
            <div className="hero-photo two">
              <Image src="/food/pizza.jpg" alt="" width={800} height={500} sizes="(max-width: 900px) 45vw, 260px" preload />
            </div>
            <div className="hero-photo three">
              <Image src="/food/idli.jpg" alt="" width={800} height={500} sizes="(max-width: 900px) 45vw, 260px" />
            </div>
            <div className="float-badge badge-a">
              <span className="badge-icon">✓</span>
              <span>
                <strong>Verified reviews</strong>
                Only delivered orders can rate
              </span>
            </div>
            <div className="float-badge badge-b">
              <span className="badge-icon">★</span>
              <span>
                <strong>Real scores</strong>
                Shown after 10 ratings
              </span>
            </div>
          </div>
        </div>
        <Suspense fallback={<div className="stats stats-skeleton" />}>
          <Stats />
        </Suspense>
      </section>

      <section id="how-it-works" className="how" aria-labelledby="how-title">
        <div className="section-inner">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title">From craving to doorstep, with reviews you can trust</h2>
          <ol className="steps">
            <li>
              <span className="step-icon" aria-hidden>
                🍽️
              </span>
              <h3>Pick a kitchen</h3>
              <p>Browse by cuisine and compare ratings, delivery times and prices at a glance.</p>
            </li>
            <li>
              <span className="step-icon" aria-hidden>
                🛵
              </span>
              <h3>Order from the menu</h3>
              <p>Open any restaurant to see its full menu, what’s sold out today, and every review.</p>
            </li>
            <li>
              <span className="step-icon" aria-hidden>
                ⭐
              </span>
              <h3>Rate what you ate</h3>
              <p>Once your order arrives, rate it. Only delivered orders count, so scores stay honest.</p>
            </li>
          </ol>
        </div>
      </section>

      <main id="restaurants" className="page browse" aria-labelledby="browse-title">
        <div className="browse-head">
          <div>
            <p className="eyebrow">Order now</p>
            <h2 id="browse-title">Restaurants delivering to you</h2>
          </div>
          <p className="browse-note">Tap a restaurant to see its menu and full reviews.</p>
        </div>
        <Suspense fallback={<ListSkeleton />}>
          <RestaurantList />
        </Suspense>
      </main>

      <footer className="site-footer">
        <div className="section-inner footer-inner">
          <div>
            <p className="footer-brand">
              <span className="brand-mark" aria-hidden>
                T
              </span>
              Tiffin Trail
            </p>
            <p>Good food, honestly rated.</p>
          </div>
          <p className="footer-note">
            A prototype. All restaurants, people and reviews are made up. Food photos from Unsplash.
          </p>
        </div>
      </footer>
    </>
  );
}

async function Stats() {
  const restaurants = await listRestaurants().catch(() => null);
  if (!restaurants || restaurants.length === 0) return null;
  const ratings = restaurants.reduce((sum, r) => sum + r.ratingCount, 0);
  const cuisines = new Set(restaurants.map((r) => r.cuisine)).size;
  const fastest = Math.min(...restaurants.map((r) => r.deliveryMinutes));
  return (
    <dl className="stats">
      <div>
        <dt>Restaurants</dt>
        <dd>{restaurants.length}</dd>
      </div>
      <div>
        <dt>Verified ratings</dt>
        <dd>{ratings.toLocaleString("en-IN")}</dd>
      </div>
      <div>
        <dt>Cuisines</dt>
        <dd>{cuisines}</dd>
      </div>
      <div>
        <dt>Fastest delivery</dt>
        <dd>{fastest} min</dd>
      </div>
    </dl>
  );
}

async function RestaurantList() {
  const restaurants = await listRestaurants();
  if (restaurants.length === 0) {
    return <p className="notice">No restaurants are open right now. Check back soon.</p>;
  }
  return <RestaurantBrowser restaurants={restaurants} />;
}

function ListSkeleton() {
  return (
    <div className="cards" role="status" aria-label="Loading restaurants">
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <div key={n} className={`skeleton card-skeleton tint-${n}`} />
      ))}
    </div>
  );
}
