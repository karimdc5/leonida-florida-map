import { defineConfig } from "vitest/config";

/** Keep in sync with netlify.toml. */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://nominatim.openstreetmap.org",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const headers = {
  "Content-Security-Policy": CSP,
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

export default defineConfig({
  build: { target: "es2022" },
  server: { headers },
  preview: { headers },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
