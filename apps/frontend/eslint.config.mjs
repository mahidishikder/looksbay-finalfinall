import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import baseConfig from "@looksbay/config/eslint";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig([
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "scripts/**"]),
  ...nextVitals,
  ...nextTs,
  ...baseConfig,
  {
    settings: {
      next: {
        rootDir: __dirname,
      },
    },
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
]);
