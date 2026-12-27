import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const dev = process.env.NODE_ENV === "development";

/**
 * Pages are generated at build time, so a nonce per request is impossible: nonces force every page to be
 * rendered on each visit. Next.js puts inline scripts into its static pages, and their hashes differ per page,
 * so script-src needs 'unsafe-inline' (the "Without Nonces" setup of the Next.js CSP guide). Everything else is
 * limited to this origin, so an injected script could not load code from, or send data to, another site.
 * React needs eval in development only. upgrade-insecure-requests is left out because it breaks
 * `next start` over plain http in some browsers, and HSTS already covers the live site.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: csp },
      // Browsers ignore this over plain http. No includeSubDomains, because the domain is not decided yet.
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    ],
  }],
  // The catalogue is read from disk, so a serverless host must be told to ship it. Unverified leads never leave the repository.
  outputFileTracingIncludes: { "/*": ["./data/*.json", "./data/models/*.json"], "/api/health": ["./data/*.json", "./data/models/*.json"] },
  outputFileTracingExcludes: { "/*": ["./data/leads/**/*"], "/api/*": ["./data/leads/**/*"] },
};
export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
