import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.saanjh.app",
  appName: "SAANJH",
  server: {
    cleartext: true,
  },
  webDir: "dist",
};

export default config;
