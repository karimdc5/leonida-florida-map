import { defineConfig } from "vitest/config";

/** HTTP header for local `vite` / `vite preview` only. GitHub Pages cannot set CSP headers;
 *  the live site relies on the <meta http-equiv> in index.html. `frame-ancestors` is valid
 *  here but cannot be expressed in a meta tag, so it is not enforced on Pages. */
const PREVIEW_CSP = [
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
  "Content-Security-Policy": PREVIEW_CSP,
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

export default defineConfig({
  base: "/leonida-florida-map/",
  build: { target: "es2022" },
  server: { headers },
  preview: { headers },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
