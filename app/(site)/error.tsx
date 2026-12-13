"use client";
import { useEffect } from "react";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="wrap flex min-h-[60vh] flex-col justify-center py-24" role="alert"><h1 className="display-lg max-w-[18ch]">Something went wrong on our side.</h1><p className="lede mt-5 max-w-[52ch]">Please try again. If it keeps happening, write to contact@swapnilonline.com{error.digest ? ` and mention ${error.digest}` : ""}.</p><p className="mt-8"><button className="btn btn-primary" onClick={reset}>Try again</button></p></div>;
}
