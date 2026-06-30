import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";

@Injectable()
export class VerificationService {
  constructor(private readonly platformDataService: PlatformDataService) {}

  getMyVerification(token: string) {
    return this.platformDataService.getVerificationSnapshot(token);
  }

  submitVerification(
    token: string,
    payload: { consentAccepted?: boolean; selfieDataUrl?: string | null },
  ) {
    return this.platformDataService.submitVerification(token, payload);
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }
}
