import type { INestApplication } from "@nestjs/common";
import { createApp } from "./bootstrap";

let appPromise: Promise<INestApplication> | null = null;

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const app = await createApp();
      await app.init();
      return app;
    })();
  }

  return appPromise;
}

export async function getServer() {
  const app = await getApp();
  return app.getHttpAdapter().getInstance();
}
