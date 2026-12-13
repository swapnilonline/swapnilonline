"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <div role="alert"><h1 className="text-[27px]">This page didn&rsquo;t load.</h1><p className="mt-3">Please try again. Your information is safe.</p><Button className="mt-5" onClick={reset}>Try again</Button></div>; }
