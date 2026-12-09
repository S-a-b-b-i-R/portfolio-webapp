import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Build-time loaders read BUILD_API_URL and GITHUB_TOKEN from the
  // environment (Vercel project settings); locally they may also come from
  // client/.env. Only these two: nothing else in .env reaches the build.
  const fromFile = loadEnv(mode, process.cwd(), ["BUILD_", "GITHUB_"]);
  for (const key of ["BUILD_API_URL", "GITHUB_TOKEN"]) {
    if (fromFile[key] && !process.env[key]) process.env[key] = fromFile[key];
  }

  return {
    plugins: [tailwindcss(), reactRouter()],
    resolve: {
      tsconfigPaths: true,
    },
    server: {
      // Same-origin /api in dev, like the Vercel rewrite in production.
      proxy: { "/api": "http://localhost:4000" },
    },
  };
});
