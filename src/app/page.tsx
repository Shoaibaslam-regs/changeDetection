import { Suspense } from "react";
import { connection } from "next/server";
import { CompareTool } from "@/components/compare/CompareTool";

/** Only a yes/no reaches the browser, never the key itself. */
async function CompareWithSetup() {
  await connection();
  const aiReady = Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_MODEL?.trim());
  return <CompareTool aiReady={aiReady} />;
}

export default function Home() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Compare two images</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Add a before and an after overhead image of the same place. Possible changes are marked for a
        person to check.
      </p>
      <Suspense fallback={<p className="mt-8" role="status">Loading…</p>}>
        <CompareWithSetup />
      </Suspense>
    </>
  );
}
