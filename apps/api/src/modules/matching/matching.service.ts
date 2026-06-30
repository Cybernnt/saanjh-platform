import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";

@Injectable()
export class MatchingService {
  constructor(private readonly platformDataService: PlatformDataService) {}

  getDailyMatches(token: string) {
    return this.platformDataService.getDailyMatches(token);
  }

  getCandidate(token: string, candidateUserId: string) {
    return this.platformDataService.getMatchCandidate(token, candidateUserId);
  }

  saveAction(
    token: string,
    payload: {
      action: "pending" | "interested" | "maybe_later" | "passed";
      recommendationId: string;
    },
  ) {
    return this.platformDataService.saveMatchAction(token, payload);
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }
}
