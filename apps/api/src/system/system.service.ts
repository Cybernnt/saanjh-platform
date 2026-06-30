import { Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { FEATURE_MODULES } from "../common/module-catalog";

@Injectable()
export class SystemService {
  constructor(private readonly configService: ConfigService) {}

  getSummary() {
    return {
      app: this.configService.get<string>("app.name", "saanjh-api"),
      version: this.configService.get<string>("app.version", "0.1.0"),
      env: this.configService.get<string>("app.env", "development"),
      phase: "foundation",
      principles: [
        "verification is core, not optional",
        "curated recommendations over infinite swiping",
        "trust, safety, and privacy are launch-critical",
      ],
      surfaces: {
        marketing: this.configService.get<string>("app.marketingUrl"),
        admin: this.configService.get<string>("app.adminUrl"),
        mobile: this.configService.get<string>("app.mobileScheme"),
      },
      moduleCount: FEATURE_MODULES.length,
    };
  }

  getHealth() {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      env: this.configService.get<string>("app.env", "development"),
      version: this.configService.get<string>("app.version", "0.1.0"),
      modules: FEATURE_MODULES.map(({ key, basePath, priority }) => ({
        key,
        basePath,
        priority,
      })),
    };
  }

  getModules() {
    return {
      total: FEATURE_MODULES.length,
      items: FEATURE_MODULES,
    };
  }

  getModuleByKey(key: string) {
    const module = FEATURE_MODULES.find((item) => item.key === key);

    if (!module) {
      throw new NotFoundException(`Unknown SAANJH module: ${key}`);
    }

    return module;
  }
}
