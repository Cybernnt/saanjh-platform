import { Global, Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { PlatformDataService } from "./platform-data.service";

@Global()
@Module({
  imports: [DatabaseModule],
  providers: [PlatformDataService],
  exports: [PlatformDataService],
})
export class PlatformDataModule {}
