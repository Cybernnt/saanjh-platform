import { Body, Controller, Get, Headers, Param, Patch } from "@nestjs/common";
import { ProfilesService } from "./profiles.service";

@Controller("profiles")
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get("me")
  getMyProfile(@Headers("authorization") authorization?: string) {
    return this.profilesService.getMyProfile(
      this.profilesService.extractToken(authorization),
    );
  }

  @Patch("me")
  updateMyProfile(
    @Headers("authorization") authorization: string | undefined,
    @Body()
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
    return this.profilesService.updateMyProfile(
      this.profilesService.extractToken(authorization),
      payload,
    );
  }

  @Get("member/:userId")
  getMemberProfile(
    @Headers("authorization") authorization: string | undefined,
    @Param("userId") userId: string,
  ) {
    return this.profilesService.getMemberProfile(
      this.profilesService.extractToken(authorization),
      userId,
    );
  }
}
