"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="startup">
      <h1>Unable to open this workspace</h1>
      <p>Check the application configuration, then try again.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
