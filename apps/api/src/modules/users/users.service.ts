import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";

@Injectable()
export class UsersService {
  constructor(private readonly platformDataService: PlatformDataService) {}

  getMe(token: string) {
    return this.platformDataService.getCurrentUser(token);
  }

  getNotifications(token: string) {
    return this.platformDataService.getNotifications(token);
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }
}
