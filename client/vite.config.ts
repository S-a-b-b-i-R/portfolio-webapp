import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Build-time loaders read BUILD_API_URL from the environment (Vercel project
  // settings); locally it may also come from client/.env.
  const fromFile = loadEnv(mode, process.cwd(), "BUILD_").BUILD_API_URL;
  if (fromFile && !process.env.BUILD_API_URL) {
    process.env.BUILD_API_URL = fromFile;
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
