import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      // Full lottie-web evaluates expressions with eval(); the light build does not.
      { find: /^lottie-web$/, replacement: "lottie-web/build/player/lottie_light" },
    ],
  },
});
