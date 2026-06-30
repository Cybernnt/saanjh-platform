import { Body, Controller, Get, Headers, Post } from "@nestjs/common";
import { VerificationService } from "./verification.service";

@Controller("verification")
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Get("me")
  getMyVerification(@Headers("authorization") authorization?: string) {
    return this.verificationService.getMyVerification(
      this.verificationService.extractToken(authorization),
    );
  }

  @Post("cases")
  submitVerification(
    @Headers("authorization") authorization: string | undefined,
    @Body() payload: { consentAccepted?: boolean; selfieDataUrl?: string | null },
  ) {
    return this.verificationService.submitVerification(
      this.verificationService.extractToken(authorization),
      payload,
    );
  }
}
