import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { colourClass, formatPrice } from "@/lib/format";
import { listRestaurants } from "@/lib/restaurants";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Find your next favourite plate</h1>
        <p>Every rating comes from an order that was delivered.</p>
      </section>
      <main className="page">
        <h2>Highest rated first</h2>
        <Suspense fallback={<ListSkeleton />}>
          <RestaurantList />
        </Suspense>
      </main>
    </>
  );
}

async function RestaurantList() {
  const restaurants = await listRestaurants();
  if (restaurants.length === 0) {
    return <p className="notice">No restaurants are open right now. Check back soon.</p>;
  }
  return (
    <ol className="cards">
      {restaurants.map((r, index) => (
        <li key={r.id}>
          <Link href={`/restaurants/${r.id}`} className={`card ${colourClass(r.id)}`}>
            <Image
              src={r.imageUrl}
              alt=""
              width={800}
              height={500}
              sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 380px"
              preload={index < 3}
            />
            <div className="card-body">
              <h3>{r.name}</h3>
              <p>
                {r.cuisine}, {r.area}
              </p>
              <p className="card-facts">
                <span>{r.deliveryMinutes} min</span>
                <span>{formatPrice(r.priceForTwo)} for two</span>
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ol>
  );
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
