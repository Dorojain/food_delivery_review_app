"use client";

export default function ErrorPage() {
  return (
    <main className="page">
      <div className="notice">
        <h1>We couldn’t load this page</h1>
        <p>Something went wrong on our side. Please try again in a moment.</p>
        <button className="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </main>
  );
}
