import { Controller, Get, Headers } from "@nestjs/common";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  getMe(@Headers("authorization") authorization?: string) {
    return this.usersService.getMe(this.usersService.extractToken(authorization));
  }

  @Get("me/notifications")
  getNotifications(@Headers("authorization") authorization?: string) {
    return this.usersService.getNotifications(
      this.usersService.extractToken(authorization),
    );
  }
}
