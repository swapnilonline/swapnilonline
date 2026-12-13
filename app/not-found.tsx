import Link from "next/link";
export default function NotFound() {
  return <main className="wrap flex min-h-[70vh] flex-col justify-center py-24"><h1 className="display-lg max-w-[18ch]">We can&rsquo;t find that page.</h1><p className="lede mt-5 max-w-[52ch]">It may have moved, or the link may have expired. One of these might be what you were looking for.</p><p className="mt-8 flex flex-wrap gap-3"><Link href="/" className="btn btn-primary">Go to the home page</Link><Link href="/solutions" className="btn btn-ghost">Solutions</Link><Link href="/insights" className="btn btn-ghost">Insights</Link><Link href="/contact" className="btn btn-ghost">Contact</Link></p></main>;
}
