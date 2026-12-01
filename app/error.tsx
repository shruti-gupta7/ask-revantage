"use client";

import { useEffect } from "react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Ask Revantage page error", error.digest || error.name); }, [error]);
  return <main className="error-state" role="alert"><span className="eyebrow">WE COULD NOT LOAD THIS VIEW</span><h1>Let’s try that again.</h1><p>Your question and source documents were not changed. Retry the view or return to Ask Revantage.</p><div><button type="button" onClick={reset}>Try again</button><a href="/">Return to Ask</a></div>{error.digest && <small>Support reference: {error.digest}</small>}</main>;
}
