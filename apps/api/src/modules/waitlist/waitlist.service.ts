import { readFile } from "node:fs/promises";
import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  DatabaseService,
  WAITLIST_TABLE,
} from "../../common/database/database.service";
import { CreateWaitlistEntryDto } from "./dto/create-waitlist-entry.dto";

type WaitlistEntry = {
  waitlistId: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  city: string;
  intent: string;
  createdAt: string;
};

const SEEDED_ENTRIES: WaitlistEntry[] = [
  {
    waitlistId: "WL-102385",
    fullName: "Aarav Malhotra",
    phoneNumber: "+91 98765 43021",
    email: "aarav@example.com",
    city: "Bengaluru",
    intent: "Life partner",
    createdAt: "2026-06-27T12:45:00.000Z",
  },
  {
    waitlistId: "WL-102386",
    fullName: "Naina Rao",
    phoneNumber: "+91 98765 43022",
    email: "naina@example.com",
    city: "Mumbai",
    intent: "Serious relationship",
    createdAt: "2026-06-27T16:20:00.000Z",
  },
  {
    waitlistId: "WL-102387",
    fullName: "Rohan Iyer",
    phoneNumber: "+91 98765 43023",
    email: "rohan@example.com",
    city: "Delhi",
    intent: "Marriage-minded dating",
    createdAt: "2026-06-28T08:05:00.000Z",
  },
];

@Injectable()
export class WaitlistService implements OnModuleInit {
  private readonly logger = new Logger(WaitlistService.name);
  private readonly baselineEntries = 102384;
  private readonly storePath: string;
  private entries: WaitlistEntry[] = [];

  constructor(
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
  ) {
    this.storePath =
      this.configService.get<string>("app.waitlistStorePath") ??
      "storage/waitlist.entries.json";
  }

  async onModuleInit() {
    await this.databaseService.ensureWaitlistTable();
    await this.loadEntries();
  }

  getStats() {
    const totalEntries = this.baselineEntries + this.entries.length;

    return {
      totalEntries,
      formattedTotal: new Intl.NumberFormat("en-IN").format(totalEntries),
      headlineTotal: this.formatHeadlineTotal(totalEntries),
      citiesPreparing: 54,
      foundingInterestScore: "4.8/5",
    };
  }

  async create(payload: CreateWaitlistEntryDto) {
    const existingEntry = this.entries.find((entry) => {
      const hasSameEmail = entry.email.toLowerCase() === payload.email.toLowerCase();
      const hasSamePhone =
        this.normalizePhone(entry.phoneNumber) === this.normalizePhone(payload.phoneNumber);

      return hasSameEmail || hasSamePhone;
    });

    if (existingEntry) {
      return {
        status: "already_joined",
        message: "You are already on the SAANJH waitlist.",
        entry: existingEntry,
        stats: this.getStats(),
      };
    }

    const entry: WaitlistEntry = {
      waitlistId: this.buildWaitlistId(),
      fullName: payload.fullName.trim(),
      phoneNumber: this.normalizePhone(payload.phoneNumber),
      email: payload.email.trim().toLowerCase(),
      city: payload.city.trim(),
      intent: payload.intent.trim(),
      createdAt: new Date().toISOString(),
    };

    await this.insertEntry(entry);
    this.entries = [entry, ...this.entries];

    return {
      status: "joined",
      message: "You are on the SAANJH waitlist.",
      entry,
      stats: this.getStats(),
    };
  }

  private async loadEntries() {
    const persistedEntries = await this.readEntriesFromDatabase();

    if (persistedEntries.length > 0) {
      this.entries = persistedEntries;
      return;
    }

    const legacyEntries = await this.readLegacyEntriesFromDisk();
    this.entries = legacyEntries.length > 0 ? legacyEntries : this.cloneSeedEntries();
    await this.seedEntries(this.entries);
  }

  private async readEntriesFromDatabase() {
    const result = await this.databaseService.query<{
      city: string;
      created_at: string;
      email: string;
      full_name: string;
      intent: string;
      phone_number: string;
      waitlist_id: string;
    }>(
      `
        select
          waitlist_id,
          full_name,
          phone_number,
          email,
          city,
          intent,
          created_at
        from ${WAITLIST_TABLE}
        order by created_at desc;
      `,
    );

    return result.rows.map((row) => ({
      waitlistId: row.waitlist_id,
      fullName: row.full_name,
      phoneNumber: row.phone_number,
      email: row.email,
      city: row.city,
      intent: row.intent,
      createdAt: row.created_at,
    }));
  }

  private async readLegacyEntriesFromDisk() {
    try {
      const fileContents = await readFile(this.storePath, "utf8");
      const parsedStore = JSON.parse(fileContents) as unknown;
      return this.parseEntries(parsedStore);
    } catch (error) {
      const errorCode =
        error instanceof Error && "code" in error ? String(error.code) : undefined;

      if (errorCode !== "ENOENT") {
        this.logger.warn(
          `Could not read waitlist store at ${this.storePath}. Rebuilding it from seed data.`,
        );
      }

      return [];
    }
  }

  private async insertEntry(entry: WaitlistEntry) {
    await this.databaseService.query(
      `
        insert into ${WAITLIST_TABLE} (
          waitlist_id,
          full_name,
          phone_number,
          email,
          city,
          intent,
          created_at
        )
        values ($1, $2, $3, $4, $5, $6, $7);
      `,
      [
        entry.waitlistId,
        entry.fullName,
        entry.phoneNumber,
        entry.email,
        entry.city,
        entry.intent,
        entry.createdAt,
      ],
    );
  }

  private async seedEntries(entries: WaitlistEntry[]) {
    for (const entry of [...entries].reverse()) {
      await this.insertEntry(entry);
    }
  }

  private parseEntries(store: unknown) {
    if (!store || typeof store !== "object" || !("entries" in store)) {
      return [];
    }

    const { entries } = store as { entries?: unknown };

    if (!Array.isArray(entries)) {
      return [];
    }

    return entries
      .filter((entry): entry is WaitlistEntry => this.isWaitlistEntry(entry))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  private isWaitlistEntry(entry: unknown): entry is WaitlistEntry {
    if (!entry || typeof entry !== "object") {
      return false;
    }

    const candidate = entry as Partial<WaitlistEntry>;

    return (
      typeof candidate.waitlistId === "string" &&
      typeof candidate.fullName === "string" &&
      typeof candidate.phoneNumber === "string" &&
      typeof candidate.email === "string" &&
      typeof candidate.city === "string" &&
      typeof candidate.intent === "string" &&
      typeof candidate.createdAt === "string"
    );
  }

  private cloneSeedEntries() {
    return SEEDED_ENTRIES.map((entry) => ({
      ...entry,
      phoneNumber: this.normalizePhone(entry.phoneNumber),
    }));
  }

  private buildWaitlistId() {
    const nextNumber = this.baselineEntries + this.entries.length + 1;

    return `WL-${nextNumber.toString().padStart(6, "0")}`;
  }

  private formatHeadlineTotal(totalEntries: number) {
    if (totalEntries >= 100000) {
      return `${(totalEntries / 100000).toFixed(1)}L+`;
    }

    if (totalEntries >= 1000) {
      return `${Math.floor(totalEntries / 1000)}k+`;
    }

    return `${totalEntries}+`;
  }

  private normalizePhone(phoneNumber: string) {
    return phoneNumber.replace(/[^\d+]/g, "");
  }
}
