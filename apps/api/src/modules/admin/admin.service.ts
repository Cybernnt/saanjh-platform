import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";

@Injectable()
export class AdminService {
  constructor(private readonly platformDataService: PlatformDataService) {}

  getOverview() {
    return this.platformDataService.getAdminOverview();
  }

  getUsers() {
    return this.platformDataService.getAdminUsers();
  }

  getVerifications() {
    const queue = this.platformDataService.getAdminVerificationQueue();
    const pendingCount = queue.cases.filter((item) => item.reviewState === "Submitted").length;
    const underReviewCount = queue.cases.filter(
      (item) => item.reviewState === "Under review",
    ).length;
    const approvedCount = queue.cases.filter(
      (item) => item.reviewState === "Approved",
    ).length;
    const rejectedCount = queue.cases.filter(
      (item) => item.reviewState === "Rejected",
    ).length;

    return {
      tabs: [
        { label: "Pending", count: pendingCount, active: true },
        { label: "Under review", count: underReviewCount, active: false },
        { label: "Approved", count: approvedCount, active: false },
        { label: "Rejected", count: rejectedCount, active: false },
      ],
      cases: queue.cases.map((item) => ({
        age: item.age,
        city: item.city,
        memberId: item.memberId,
        name: item.name,
        reviewNote: item.reviewerNote,
        state: item.reviewState,
        submittedAt: item.submittedAt,
        verificationCaseId: item.verificationCaseId,
        visualKey: item.visualKey,
      })),
      lastUpdatedAt: queue.lastUpdatedAt,
    };
  }

  reviewVerification(
    caseId: string,
    payload: {
      decision: "Approved" | "Rejected" | "Review later" | "Under review";
      reviewerName?: string;
      reviewerNote?: string;
    },
  ) {
    return this.platformDataService.reviewVerificationCase(caseId, payload);
  }

  getReports() {
    return this.platformDataService.getAdminReports();
  }

  updateReport(
    reportId: string,
    payload: { assignee?: string; note?: string; status: "Open" | "In review" | "Resolved" },
  ) {
    return this.platformDataService.updateAdminReport(reportId, payload);
  }
}
