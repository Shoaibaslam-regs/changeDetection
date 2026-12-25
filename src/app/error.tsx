"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="rounded-lg border-2 border-red-700 bg-white p-6">
      <h1 className="text-xl font-semibold">This page could not be shown</h1>
      <p className="mt-2">Your images were not changed. Try loading the page again.</p>
      <button onClick={reset} className="mt-4 min-h-12 rounded-md bg-brand px-6 font-medium text-white">
        Try again
      </button>
    </div>
  );
}
