import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// Pages are cached, so a per-request nonce isn't possible. Inline scripts are allowed, but nothing may be loaded
// from an unlisted host, framed, or used as a plugin, and forms can only post back to this site.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${dev ? "'unsafe-eval' " : ""}https://www.googletagmanager.com https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self'",
  `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com ${supabase} ${dev ? "ws:" : ""}`.trim(),
  "frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com",
  "media-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // Keep Turbopack scoped to this repo even though a package-lock exists higher up.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg", "@react-pdf/renderer"],
  outputFileTracingIncludes: { "/api/**": ["./assets/fonts/*"], "/**": ["./content/insights/*", "./content/blog/*"] },
  experimental: { serverActions: { bodySizeLimit: "4500kb" } },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
      // Private links must not leak through the referrer, and signed-in pages must not be indexed or cached.
      ...["/assessment/result/:path*", "/website-audit/:token", "/proposal/:path*", "/book/manage/:path*", "/pay/:path*", "/admin/:path*", "/portal/:path*", "/login/:path*"].map((source) => ({
        source, headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
  // Paths from the old WordPress site, so old links and search results still land somewhere useful.
  async redirects() {
    return [
      { source: "/privacy-policy", destination: "/privacy", permanent: true },
      { source: "/refund-policy", destination: "/refunds", permanent: true },
      { source: "/earning-disclaimer", destination: "/refunds", permanent: true },
      { source: "/health-assessment", destination: "/assessment", permanent: false },
      { source: "/calculator", destination: "/revenue-calculator", permanent: false },
      { source: "/case-studies", destination: "/results", permanent: false },
    ];
  },
};

export default nextConfig;
