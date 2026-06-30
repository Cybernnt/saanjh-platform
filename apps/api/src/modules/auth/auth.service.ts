import { Injectable } from "@nestjs/common";
import { PlatformDataService } from "../../common/platform/platform-data.service";
import { SupabaseIdentityService } from "./supabase-identity.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly platformDataService: PlatformDataService,
    private readonly supabaseIdentityService: SupabaseIdentityService,
  ) {}

  async exchangeSupabaseSession(payload: { accessToken: string }) {
    const identity = await this.supabaseIdentityService.getIdentity(
      payload.accessToken.trim(),
    );

    return this.platformDataService.createSupabaseSession(identity);
  }

  getSession(token: string) {
    return this.platformDataService.getSessionSnapshot(token);
  }

  logout(token: string) {
    return this.platformDataService.logout(token);
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }
}
