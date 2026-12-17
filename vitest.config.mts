import { defineConfig } from "vitest/config";

// Run Vitest through `npm test` (scripts/vitest.mjs), not `npx vitest`:
// the script fixes a Windows drive-letter issue before Vitest starts.
export default defineConfig({
  resolve: {
    // Resolve the "@/..." import alias from tsconfig.json.
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
  },
});
