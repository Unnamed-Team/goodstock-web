import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const scriptSrc = isDev
  ? "'self' 'unsafe-inline' 'unsafe-eval'"
  : "'self' 'unsafe-inline'";

const cspHeader = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  `script-src ${scriptSrc}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' ws: wss: https://goodstock.up.railway.app wss://goodstock.up.railway.app http://127.0.0.1:7860 ws://127.0.0.1:7860 http://localhost:7860 ws://localhost:7860",
  "worker-src 'self' blob:",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  compress: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: cspHeader },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
        ],
      },
    ];
  },
  async rewrites() {
    const internalApi =
      process.env.GOODSTOCK_INTERNAL_API_URL ?? "http://127.0.0.1:7860";
    return [
      {
        source: "/ws/:path*",
        destination: `${internalApi}/ws/:path*`,
      },
      {
        source: "/api/:path*",
        destination: `${internalApi}/api/:path*`,
      },
      {
        source: "/mcp",
        destination: `${internalApi}/mcp`,
      },
      {
        source: "/mcp/:path*",
        destination: `${internalApi}/mcp/:path*`,
      },
      {
        source: "/docs",
        destination: `${internalApi}/docs`,
      },
      {
        source: "/redoc",
        destination: `${internalApi}/redoc`,
      },
      {
        source: "/openapi.json",
        destination: `${internalApi}/openapi.json`,
      },
    ];
  },
};

export default nextConfig;
