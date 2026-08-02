import { defineConfig } from "tsup";

export default defineConfig((options) => ({
  entry: ["src/index.ts", "src/config.ts"],
  format: ["cjs", "esm"],
  dts: true,
  clean: !options.watch,
  shims: true,
  sourcemap: true,
  // Bundle better-auth into the output to avoid ERR_REQUIRE_ESM on Vercel.
  // better-auth is ESM-only, but our CJS consumers (apps/api via tsc) need require() to work.
  noExternal: [/^better-auth/],
}));
