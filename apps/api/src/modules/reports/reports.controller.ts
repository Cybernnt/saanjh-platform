import { Body, Controller, Headers, Post } from "@nestjs/common";
import { ReportsService } from "./reports.service";

@Controller("reports")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  createReport(
    @Headers("authorization") authorization: string | undefined,
    @Body()
    payload: {
      blockAfterReport?: boolean;
      conversationId?: string | null;
      detail?: string;
      reason: string;
      reportedUserId: string;
    },
  ) {
    return this.reportsService.createReport(
      this.reportsService.extractToken(authorization),
      payload,
    );
  }

  @Post("block")
  blockMember(
    @Headers("authorization") authorization: string | undefined,
    @Body() payload: { memberId: string },
  ) {
    return this.reportsService.blockMember(
      this.reportsService.extractToken(authorization),
      payload.memberId,
    );
  }
}
