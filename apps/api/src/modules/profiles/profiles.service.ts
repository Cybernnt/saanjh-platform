import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";

@Injectable()
export class ProfilesService {
  constructor(private readonly platformDataService: PlatformDataService) {}

  getMyProfile(token: string) {
    return this.platformDataService.getMyProfile(token);
  }

  updateMyProfile(
    token: string,
    payload: Partial<{
      age: number;
      ageMax: number;
      ageMin: number;
      bio: string;
      city: string;
      diet: string;
      education: string;
      fullName: string;
      height: string;
      intent: string;
      interests: string[];
      languages: string[];
      occupation: string;
      preferredCities: string[];
      preferredIntents: string[];
      prompts: { question: string; answer: string }[];
      religion: string;
      state: string;
    }>,
  ) {
    return this.platformDataService.updateMyProfile(token, payload);
  }

  getMemberProfile(token: string, userId: string) {
    return this.platformDataService.getMemberProfile(token, userId);
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }
}
