"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="en"><body><main className="error-state" role="alert"><h1>Ask Revantage is temporarily unavailable.</h1><p>Nothing was submitted. Try again, then contact the support owner if the problem continues.</p><div><button type="button" onClick={reset}>Try again</button><a href="/">Return home</a></div></main></body></html>;
}
