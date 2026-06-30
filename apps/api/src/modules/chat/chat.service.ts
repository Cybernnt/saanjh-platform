import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";

@Injectable()
export class ChatService {
  constructor(private readonly platformDataService: PlatformDataService) {}

  getConversations(token: string) {
    return this.platformDataService.getConversations(token);
  }

  getConversation(token: string, conversationId: string) {
    return this.platformDataService.getConversationDetail(token, conversationId);
  }

  sendMessage(token: string, conversationId: string, payload: { body: string }) {
    return this.platformDataService.sendConversationMessage(
      token,
      conversationId,
      payload,
    );
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }
}
