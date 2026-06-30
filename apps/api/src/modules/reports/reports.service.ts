import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";

@Injectable()
export class ReportsService {
  constructor(private readonly platformDataService: PlatformDataService) {}

  createReport(
    token: string,
    payload: {
      blockAfterReport?: boolean;
      conversationId?: string | null;
      detail?: string;
      reason: string;
      reportedUserId: string;
    },
  ) {
    return this.platformDataService.createReport(token, payload);
  }

  blockMember(token: string, memberId: string) {
    return this.platformDataService.blockMember(token, memberId);
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }
}
