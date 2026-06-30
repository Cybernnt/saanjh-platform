type WorkerEnv = Env & {
  WORKER_SHARED_TOKEN?: string;
};

type ProfileCoachRequest = {
  bio: string;
  city?: string;
  fullName?: string;
  interests: string[];
  intent?: string;
  occupation?: string;
  promptAnswer?: string;
};

type ProfileCoachResponse = {
  highlights: string[];
  polishedBio: string;
  suggestions: string[];
};

type ConversationStarterRequest = {
  about?: string;
  fullName: string;
  interests: string[];
  intent?: string;
  occupation?: string;
};

type ConversationStarterResponse = {
  openers: string[];
  suggestions: string[];
  tone: string;
};

const DEFAULT_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

const PROFILE_COACH_SCHEMA = {
  type: "object",
  properties: {
    polishedBio: {
      type: "string",
    },
    highlights: {
      type: "array",
      items: {
        type: "string",
      },
      minItems: 3,
      maxItems: 3,
    },
    suggestions: {
      type: "array",
      items: {
        type: "string",
      },
      minItems: 3,
      maxItems: 3,
    },
  },
  required: ["polishedBio", "highlights", "suggestions"],
} as const;

const CONVERSATION_STARTER_SCHEMA = {
  type: "object",
  properties: {
    openers: {
      type: "array",
      items: {
        type: "string",
      },
      minItems: 3,
      maxItems: 3,
    },
    suggestions: {
      type: "array",
      items: {
        type: "string",
      },
      minItems: 3,
      maxItems: 3,
    },
    tone: {
      type: "string",
    },
  },
  required: ["openers", "suggestions", "tone"],
} as const;

export default {
  async fetch(request, env): Promise<Response> {
    const bindings = env as WorkerEnv;
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return jsonResponse({
        model: bindings.DEFAULT_AI_MODEL ?? DEFAULT_MODEL,
        status: "ok",
      });
    }

    if (request.method !== "POST") {
      return jsonResponse({ message: "Not found" }, 404);
    }

    if (!isAuthorized(request, bindings.WORKER_SHARED_TOKEN)) {
      return jsonResponse({ message: "Unauthorized" }, 401);
    }

    try {
      if (url.pathname === "/profile-coach") {
        const payload = normalizeProfileCoachPayload(await request.json());
        const response = await bindings.AI.run(bindings.DEFAULT_AI_MODEL ?? DEFAULT_MODEL, {
          messages: buildProfileCoachMessages(payload),
          response_format: {
            type: "json_schema",
            json_schema: PROFILE_COACH_SCHEMA,
          },
        });

        return jsonResponse(sanitizeProfileCoachResponse(readWorkerResponse(response)));
      }

      if (url.pathname === "/conversation-starter") {
        const payload = normalizeConversationStarterPayload(await request.json());
        const response = await bindings.AI.run(bindings.DEFAULT_AI_MODEL ?? DEFAULT_MODEL, {
          messages: buildConversationStarterMessages(payload),
          response_format: {
            type: "json_schema",
            json_schema: CONVERSATION_STARTER_SCHEMA,
          },
        });

        return jsonResponse(
          sanitizeConversationStarterResponse(readWorkerResponse(response)),
        );
      }

      return jsonResponse({ message: "Not found" }, 404);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "The AI worker could not process that request.";

      return jsonResponse(
        {
          message,
        },
        500,
      );
    }
  },
} satisfies ExportedHandler<Env>;

function buildProfileCoachMessages(payload: ProfileCoachRequest) {
  return [
    {
      role: "system",
      content:
        "You are SAANJH, a thoughtful profile coach for a trust-first matchmaking app in India. Rewrite bios so they feel warm, human, specific, and serious without sounding stiff, salesy, or cheesy. Never invent facts. Keep the polished bio under 95 words. Make the tone respectful, grounded, and optimistic.",
    },
    {
      role: "user",
      content: JSON.stringify({
        profile: {
          bio: payload.bio,
          city: payload.city,
          fullName: payload.fullName,
          intent: payload.intent,
          interests: payload.interests,
          occupation: payload.occupation,
          promptAnswer: payload.promptAnswer,
        },
        responseRules: {
          highlights: "3 short ideas about what already works well.",
          polishedBio: "One improved bio in first person.",
          suggestions: "3 actionable edits the member can apply elsewhere in the profile.",
        },
      }),
    },
  ];
}

function buildConversationStarterMessages(payload: ConversationStarterRequest) {
  return [
    {
      role: "system",
      content:
        "You are SAANJH, a conversation coach for serious relationship discovery. Write first messages that feel warm, specific, and easy to answer. Avoid comments about looks, flirting that feels too forward, or anything copy-paste generic. Keep each opener under 28 words.",
    },
    {
      role: "user",
      content: JSON.stringify({
        matchProfile: {
          about: payload.about,
          fullName: payload.fullName,
          intent: payload.intent,
          interests: payload.interests,
          occupation: payload.occupation,
        },
        responseRules: {
          openers: "3 distinct first messages.",
          suggestions: "3 short tips for sounding more personal.",
          tone: "A 2-5 word description of the tone.",
        },
      }),
    },
  ];
}

function normalizeProfileCoachPayload(value: unknown): ProfileCoachRequest {
  const payload = asRecord(value);

  return {
    bio: normalizeText(payload.bio, 420),
    city: normalizeOptionalText(payload.city, 80),
    fullName: normalizeOptionalText(payload.fullName, 80),
    interests: normalizeList(payload.interests, 5, 40),
    intent: normalizeOptionalText(payload.intent, 80),
    occupation: normalizeOptionalText(payload.occupation, 80),
    promptAnswer: normalizeOptionalText(payload.promptAnswer, 220),
  };
}

function normalizeConversationStarterPayload(value: unknown): ConversationStarterRequest {
  const payload = asRecord(value);

  return {
    about: normalizeOptionalText(payload.about, 280),
    fullName: normalizeText(payload.fullName, 80) || "there",
    interests: normalizeList(payload.interests, 5, 40),
    intent: normalizeOptionalText(payload.intent, 80),
    occupation: normalizeOptionalText(payload.occupation, 80),
  };
}

function sanitizeProfileCoachResponse(value: unknown): ProfileCoachResponse {
  const response = asRecord(value);
  const polishedBio = normalizeText(response.polishedBio, 420);

  return {
    highlights: normalizeList(response.highlights, 3, 160),
    polishedBio:
      polishedBio ||
      "Warm, grounded, and ready for something real. I value kindness, steady communication, and building a peaceful life with the right person.",
    suggestions: normalizeList(response.suggestions, 3, 180),
  };
}

function sanitizeConversationStarterResponse(
  value: unknown,
): ConversationStarterResponse {
  const response = asRecord(value);

  return {
    openers: normalizeList(response.openers, 3, 220),
    suggestions: normalizeList(response.suggestions, 3, 180),
    tone: normalizeText(response.tone, 80) || "warm and curious",
  };
}

function readWorkerResponse(value: unknown) {
  const response = asRecord(value).response;
  return response ?? value;
}

function normalizeList(value: unknown, limit: number, maxLength: number) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeText(item, maxLength))
    .filter((item) => item.length > 0)
    .slice(0, limit);
}

function normalizeOptionalText(value: unknown, maxLength: number) {
  const normalized = normalizeText(value, maxLength);
  return normalized.length > 0 ? normalized : undefined;
}

function normalizeText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, maxLength) : "";
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function isAuthorized(request: Request, expectedToken?: string) {
  if (!expectedToken) {
    return true;
  }

  const header = request.headers.get("authorization");

  if (!header?.startsWith("Bearer ")) {
    return false;
  }

  return constantTimeEqual(header.replace("Bearer ", "").trim(), expectedToken);
}

function constantTimeEqual(left: string, right: string) {
  const encoder = new TextEncoder();
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  let mismatch = leftBytes.length ^ rightBytes.length;

  const maxLength = Math.max(leftBytes.length, rightBytes.length);
  for (let index = 0; index < maxLength; index += 1) {
    mismatch |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0);
  }

  return mismatch === 0;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
    },
  });
}
