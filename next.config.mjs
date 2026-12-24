const scriptEval =
  process.env.NODE_ENV === "development"
    ? "'unsafe-eval'"
    : "'wasm-unsafe-eval'";

/**
 * Content Security Policy.
 *
 * `unsafe-inline` is required for Next.js' inline bootstrap scripts, and
 * `wasm-unsafe-eval` for the Rive WASM runtime. Plain `unsafe-eval` is only
 * needed by the development server, so production does not allow it.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${scriptEval} https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' blob: data: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  // unpkg / jsdelivr are where @rive-app/react-canvas loads its WASM runtime
  // (with jsdelivr as the fallback host).
  "connect-src 'self' https://www.google-analytics.com https://www.googletagmanager.com https://unpkg.com https://cdn.jsdelivr.net",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Defence in depth alongside frame-ancestors for older browsers.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't advertise the framework version to attackers.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Photo wall images rarely change, so let browsers keep them for a week.
        source: "/images/photos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
};

export default nextConfig;
