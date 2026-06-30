import { join } from "node:path";
import { registerAs } from "@nestjs/config";

export default registerAs("app", () => ({
  name: process.env.APP_NAME ?? "saanjh-api",
  version: process.env.APP_VERSION ?? "0.1.0",
  env: process.env.NODE_ENV ?? "development",
  port: Number.parseInt(process.env.PORT ?? "4000", 10),
  marketingUrl: process.env.MARKETING_URL ?? "http://127.0.0.1:3003",
  adminUrl: process.env.ADMIN_URL ?? "http://127.0.0.1:4174",
  mobileScheme: process.env.MOBILE_SCHEME ?? "saanjh://",
  platformStorePath:
    process.env.PLATFORM_STORE_PATH ??
    join(process.cwd(), "storage", "platform.store.json"),
  waitlistStorePath:
    process.env.WAITLIST_STORE_PATH ??
    join(process.cwd(), "storage", "waitlist.entries.json"),
}));
