import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Architecture rules (see docs/ARCHITECTURE.md §3). Breaking one fails CI.
 */
const noModuleInternals = {
  group: ["@/modules/*/internal", "@/modules/*/internal/*"],
  message: "A module's internal/ folder is private. Import its actions, queries, schemas or components instead.",
};
const noServiceRole = {
  group: ["@/lib/supabase/admin"],
  message: "The service-role client bypasses RLS. Use it only inside src/modules/**.",
};
const noAppFromLib = {
  group: ["@/app/*", "@/modules/*"],
  message: "src/lib is the bottom layer and must not import from app/ or modules/.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/app/**", "src/components/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [noModuleInternals, noServiceRole] }] },
  },
  {
    files: ["src/modules/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@/app/*"], message: "Modules must not depend on routes." }, noModuleInternals] },
      ],
    },
  },
  {
    files: ["src/lib/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [noAppFromLib] }] },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
]);

export default eslintConfig;
