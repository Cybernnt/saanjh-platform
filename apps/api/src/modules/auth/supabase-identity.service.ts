import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createClient } from "@supabase/supabase-js";

type SupabaseIdentity = {
  provider: "supabase";
  externalAuthId: string;
  email: string | null;
  fullName: string | null;
  phoneNumber: string | null;
};

@Injectable()
export class SupabaseIdentityService {
  constructor(private readonly configService: ConfigService) {}

  async getIdentity(accessToken: string): Promise<SupabaseIdentity> {
    const supabaseUrl = this.configService.get<string>("SUPABASE_URL");
    const publishableKey =
      this.configService.get<string>("SUPABASE_PUBLISHABLE_KEY");

    if (!supabaseUrl || !publishableKey) {
      throw new UnauthorizedException("Supabase authentication is not configured.");
    }

    const supabase = createClient(supabaseUrl, publishableKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data, error } = await supabase.auth.getUser(accessToken);

    if (error || !data.user) {
      throw new UnauthorizedException("Your Supabase session could not be verified.");
    }

    const { user } = data;
    const userMetadata = user.user_metadata ?? {};
    const email =
      typeof user.email === "string" ? user.email.trim().toLowerCase() : null;
    const phoneNumber =
      typeof user.phone === "string" ? user.phone.trim() : null;
    const fullNameCandidate =
      typeof userMetadata.full_name === "string"
        ? userMetadata.full_name
        : typeof userMetadata.name === "string"
          ? userMetadata.name
          : null;

    return {
      provider: "supabase",
      externalAuthId: user.id,
      email,
      fullName: fullNameCandidate?.trim() || null,
      phoneNumber,
    };
  }
}
