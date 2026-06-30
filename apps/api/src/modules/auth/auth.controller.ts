import { Body, Controller, Get, Headers, Post } from "@nestjs/common";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("supabase/exchange")
  exchangeSupabaseSession(@Body() payload: { accessToken: string }) {
    return this.authService.exchangeSupabaseSession(payload);
  }

  @Get("session")
  getSession(@Headers("authorization") authorization?: string) {
    return this.authService.getSession(this.authService.extractToken(authorization));
  }

  @Post("logout")
  logout(@Headers("authorization") authorization?: string) {
    return this.authService.logout(this.authService.extractToken(authorization));
  }
}
