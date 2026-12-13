"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) { return <div role="alert"><h1 className="text-[27px]">This page didn&rsquo;t load.</h1><p className="mt-3">Try again. If it keeps failing, look in Settings, Errors{error.digest ? ` (${error.digest})` : ""}.</p><Button className="mt-5" onClick={reset}>Try again</Button></div>; }
