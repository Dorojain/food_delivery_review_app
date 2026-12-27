import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <div className="notice">
        <h1>We can’t find that page</h1>
        <p>The restaurant may have moved or closed.</p>
        <Link className="button" href="/">
          See all restaurants
        </Link>
      </div>
    </main>
  );
}
