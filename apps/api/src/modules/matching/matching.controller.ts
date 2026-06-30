import { Body, Controller, Get, Headers, Param, Post } from "@nestjs/common";
import { MatchingService } from "./matching.service";

@Controller("matching")
export class MatchingController {
  constructor(private readonly matchingService: MatchingService) {}

  @Get("daily")
  getDailyMatches(@Headers("authorization") authorization?: string) {
    return this.matchingService.getDailyMatches(
      this.matchingService.extractToken(authorization),
    );
  }

  @Get("candidates/:candidateUserId")
  getCandidate(
    @Headers("authorization") authorization: string | undefined,
    @Param("candidateUserId") candidateUserId: string,
  ) {
    return this.matchingService.getCandidate(
      this.matchingService.extractToken(authorization),
      candidateUserId,
    );
  }

  @Post("actions")
  saveAction(
    @Headers("authorization") authorization: string | undefined,
    @Body() payload: { action: "pending" | "interested" | "maybe_later" | "passed"; recommendationId: string },
  ) {
    return this.matchingService.saveAction(
      this.matchingService.extractToken(authorization),
      payload,
    );
  }
}
