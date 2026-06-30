import "reflect-metadata";
import { ConfigService } from "@nestjs/config";
import { createApp } from "./bootstrap";

async function bootstrap() {
  const app = await createApp();
  const configService = app.get(ConfigService);
  const port = configService.get<number>("app.port", 4000);

  await app.listen(port, "0.0.0.0");
  console.log(`SAANJH API is running on http://127.0.0.1:${port}/api/v1`);
}

void bootstrap();
