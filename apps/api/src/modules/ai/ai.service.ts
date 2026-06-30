import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PlatformDataService } from "../../common/platform/platform-data.service";
import type {
  AiUsageResponse,
  ConversationStarterInput,
  ConversationStarterResponse,
  ProfileCoachInput,
  ProfileCoachResponse,
} from "./ai.types";

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly platformDataService: PlatformDataService,
  ) {}

  async profileCoach(token: string, payload: ProfileCoachInput): Promise<ProfileCoachResponse> {
    const normalizedInput = this.normalizeProfileCoachInput(payload);
    const workerResponse = await this.callWorkerProfileCoach(normalizedInput);

    if (workerResponse) {
      await this.platformDataService.recordAiUsage(token, {
        feature: "profile-coach",
        promptSummary: `Bio ${normalizedInput.bio.length} chars, ${normalizedInput.interests.length} interests`,
      });
      return workerResponse;
    }

    const fallback = await this.platformDataService.createProfileCoaching(token, normalizedInput);
    return {
      ...fallback,
      provider: "local-fallback",
    };
  }

  async conversationStarter(
    token: string,
    payload: ConversationStarterInput,
  ): Promise<ConversationStarterResponse> {
    const normalizedInput = this.normalizeConversationStarterInput(payload);
    const workerResponse = await this.callWorkerConversationStarter(normalizedInput);

    if (workerResponse) {
      await this.platformDataService.recordAiUsage(token, {
        feature: "conversation-starter",
        promptSummary: `Starter for ${normalizedInput.fullName}`,
      });
      return workerResponse;
    }

    const fallback = await this.platformDataService.createConversationStarters(
      token,
      normalizedInput,
    );
    return {
      ...fallback,
      provider: "local-fallback",
    };
  }

  getUsage(token: string): AiUsageResponse {
    return this.platformDataService.getAiUsageSummary(token);
  }

  extractToken(authorization?: string) {
    return authorization?.replace("Bearer ", "").trim() ?? "";
  }

  private async callWorkerProfileCoach(
    payload: ProfileCoachInput,
  ): Promise<ProfileCoachResponse | null> {
    const response = await this.callWorker("/profile-coach", payload);
    return this.normalizeProfileCoachResponse(response);
  }

  private async callWorkerConversationStarter(
    payload: ConversationStarterInput,
  ): Promise<ConversationStarterResponse | null> {
    const response = await this.callWorker("/conversation-starter", payload);
    return this.normalizeConversationStarterResponse(response);
  }

  private async callWorker(path: string, payload: unknown) {
    const workerUrl = this.resolveWorkerUrl(path);

    if (!workerUrl) {
      return null;
    }

    try {
      const sharedToken = this.configService.get<string>("CLOUDFLARE_AI_WORKER_TOKEN");
      const response = await fetch(workerUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(sharedToken
            ? {
                Authorization: `Bearer ${sharedToken}`,
              }
            : undefined),
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) {
        this.logger.warn(`Cloudflare AI worker returned ${response.status} for ${path}.`);
        return null;
      }

      return (await response.json()) as unknown;
    } catch (error) {
      this.logger.warn(
        `Cloudflare AI worker request failed for ${path}: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
      return null;
    }
  }

  private resolveWorkerUrl(path: string) {
    const baseUrl = this.configService.get<string>("CLOUDFLARE_AI_WORKER_URL")?.trim();

    if (!baseUrl) {
      return null;
    }

    return new URL(path.replace(/^\//, ""), baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`)
      .toString();
  }

  private normalizeProfileCoachInput(payload: ProfileCoachInput): ProfileCoachInput {
    return {
      bio: this.asText(payload.bio, 420),
      city: this.asOptionalText(payload.city, 80),
      fullName: this.asOptionalText(payload.fullName, 80),
      interests: this.pickStringList(payload.interests, 5, 40),
      intent: this.asOptionalText(payload.intent, 80),
      occupation: this.asOptionalText(payload.occupation, 80),
      promptAnswer: this.asOptionalText(payload.promptAnswer, 220),
    };
  }

  private normalizeConversationStarterInput(
    payload: ConversationStarterInput,
  ): ConversationStarterInput {
    return {
      about: this.asOptionalText(payload.about, 280),
      fullName: this.asText(payload.fullName, 80) || "there",
      interests: this.pickStringList(payload.interests, 5, 40),
      intent: this.asOptionalText(payload.intent, 80),
      occupation: this.asOptionalText(payload.occupation, 80),
    };
  }

  private normalizeProfileCoachResponse(value: unknown): ProfileCoachResponse | null {
    if (!this.isRecord(value)) {
      return null;
    }

    const polishedBio = this.asText(value.polishedBio, 420);
    const highlights = this.pickStringList(value.highlights, 3, 160);
    const suggestions = this.pickStringList(value.suggestions, 3, 180);

    if (!polishedBio || highlights.length === 0 || suggestions.length === 0) {
      return null;
    }

    return {
      highlights,
      polishedBio,
      provider: "cloudflare-worker",
      suggestions,
    };
  }

  private normalizeConversationStarterResponse(
    value: unknown,
  ): ConversationStarterResponse | null {
    if (!this.isRecord(value)) {
      return null;
    }

    const openers = this.pickStringList(value.openers, 3, 220);
    const suggestions = this.pickStringList(value.suggestions, 3, 180);
    const tone = this.asText(value.tone, 80);

    if (openers.length === 0 || suggestions.length === 0 || !tone) {
      return null;
    }

    return {
      openers,
      provider: "cloudflare-worker",
      suggestions,
      tone,
    };
  }

  private pickStringList(value: unknown, limit: number, maxLength = 140) {
    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .map((item) => this.asText(item, maxLength))
      .filter((item) => item.length > 0)
      .slice(0, limit);
  }

  private asOptionalText(value: unknown, maxLength: number) {
    const normalized = this.asText(value, maxLength);
    return normalized.length > 0 ? normalized : undefined;
  }

  private asText(value: unknown, maxLength: number) {
    return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, maxLength) : "";
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }
}
