import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const previewAllowedHosts = process.env.VITE_PREVIEW_ALLOWED_HOSTS
  ?.split(",")
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react()],
  preview: {
    allowedHosts: previewAllowedHosts,
    host: "127.0.0.1",
    port: 4175,
    strictPort: true,
  },
  server: {
    host: "127.0.0.1",
    port: 3004,
    strictPort: true,
  },
});
