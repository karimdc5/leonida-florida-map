import js from "@eslint/js";
import tseslint from "typescript-eslint";
export default tseslint.config(
  { ignores: ["dist", "node_modules", "public", "test-results", "playwright-report"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { languageOptions: { globals: { window: "readonly", document: "readonly", fetch: "readonly", console: "readonly", URL: "readonly", URLSearchParams: "readonly", AbortController: "readonly", setTimeout: "readonly", clearTimeout: "readonly", process: "readonly" } } },
);
