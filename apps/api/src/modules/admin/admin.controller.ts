import { Body, Controller, Get, Param, Patch } from "@nestjs/common";
import { AdminService } from "./admin.service";

@Controller("admin")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("overview")
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get("users")
  getUsers() {
    return this.adminService.getUsers();
  }

  @Get("verifications")
  getVerifications() {
    return this.adminService.getVerifications();
  }

  @Patch("verifications/:caseId")
  reviewVerification(
    @Param("caseId") caseId: string,
    @Body()
    payload: {
      decision: "Approved" | "Rejected" | "Review later" | "Under review";
      reviewerName?: string;
      reviewerNote?: string;
    },
  ) {
    return this.adminService.reviewVerification(caseId, payload);
  }

  @Get("reports")
  getReports() {
    return this.adminService.getReports();
  }

  @Patch("reports/:reportId")
  updateReport(
    @Param("reportId") reportId: string,
    @Body() payload: { assignee?: string; note?: string; status: "Open" | "In review" | "Resolved" },
  ) {
    return this.adminService.updateReport(reportId, payload);
  }
}
