import { Body, Controller, Get, Headers, Post } from "@nestjs/common";
import { AiService } from "./ai.service";
import type { ConversationStarterInput, ProfileCoachInput } from "./ai.types";

@Controller("ai")
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post("profile-coach")
  profileCoach(
    @Headers("authorization") authorization: string | undefined,
    @Body() payload: ProfileCoachInput,
  ) {
    return this.aiService.profileCoach(this.aiService.extractToken(authorization), payload);
  }

  @Post("conversation-starter")
  conversationStarter(
    @Headers("authorization") authorization: string | undefined,
    @Body() payload: ConversationStarterInput,
  ) {
    return this.aiService.conversationStarter(
      this.aiService.extractToken(authorization),
      payload,
    );
  }

  @Get("usage")
  getUsage(@Headers("authorization") authorization: string | undefined) {
    return this.aiService.getUsage(this.aiService.extractToken(authorization));
  }
}
