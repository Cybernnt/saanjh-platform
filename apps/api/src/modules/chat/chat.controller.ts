import { Body, Controller, Get, Headers, Param, Post } from "@nestjs/common";
import { ChatService } from "./chat.service";

@Controller("chat")
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get("conversations")
  getConversations(@Headers("authorization") authorization?: string) {
    return this.chatService.getConversations(this.chatService.extractToken(authorization));
  }

  @Get("conversations/:conversationId")
  getConversation(
    @Headers("authorization") authorization: string | undefined,
    @Param("conversationId") conversationId: string,
  ) {
    return this.chatService.getConversation(
      this.chatService.extractToken(authorization),
      conversationId,
    );
  }

  @Post("conversations/:conversationId/messages")
  sendMessage(
    @Headers("authorization") authorization: string | undefined,
    @Param("conversationId") conversationId: string,
    @Body() payload: { body: string },
  ) {
    return this.chatService.sendMessage(
      this.chatService.extractToken(authorization),
      conversationId,
      payload,
    );
  }
}
