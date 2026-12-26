import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { screenQuery } from "./src/styles/breakpoints.mjs";
import { metadataUrl } from "./src/data/downloads.mjs";

// CSS custom properties cannot appear in media query conditions.
const responsiveMedia = {
  postcssPlugin: "lattice-media",
  AtRule: {
    media(rule) {
      rule.params = rule.params.replace(/\(--(from|below)-(\w+)\)/g, (_, direction, size) => screenQuery(size, direction));
    }
  }
};

const metadata = new URL(metadataUrl);
const proxy = {
  "^/nightly/maven-metadata\\.xml$": {
    target: metadata.origin,
    changeOrigin: true,
    rewrite: () => metadata.pathname
  }
};

export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [responsiveMedia] } },
  server: { proxy },
  preview: { proxy },
  build: {
    target: "esnext",
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"]
        }
      }
    }
  }
});
