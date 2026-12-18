import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// TanStack Router uses the checked-in route tree. Regenerate with the Start
// dev server when adding routes. This target requires no SSR runtime.
export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: { tsconfigPaths: true },
  build: { outDir: "dist/client" },
});
