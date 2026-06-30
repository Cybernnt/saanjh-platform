import { Controller, Get, Param } from "@nestjs/common";
import { SystemService } from "./system.service";

@Controller()
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  @Get()
  getSummary() {
    return this.systemService.getSummary();
  }

  @Get("health")
  getHealth() {
    return this.systemService.getHealth();
  }

  @Get("modules")
  getModules() {
    return this.systemService.getModules();
  }

  @Get("modules/:key")
  getModuleByKey(@Param("key") key: string) {
    return this.systemService.getModuleByKey(key);
  }
}
