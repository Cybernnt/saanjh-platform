import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

const PLATFORM_STATE_TABLE = "saanjh_platform_state";
const WAITLIST_TABLE = "saanjh_waitlist_entries";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;

  constructor(private readonly configService: ConfigService) {
    const connectionString = this.configService.get<string>("DATABASE_URL");

    if (!connectionString) {
      throw new Error("DATABASE_URL is required to run the SAANJH API.");
    }

    this.pool = new Pool({
      connectionString,
      max: 6,
      ssl: connectionString.includes("supabase.co")
        ? {
            rejectUnauthorized: false,
          }
        : undefined,
    });
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  async ensurePlatformTables() {
    await this.query(`
      create table if not exists ${PLATFORM_STATE_TABLE} (
        state_key text primary key,
        store jsonb not null,
        created_at timestamptz not null default timezone('utc', now()),
        updated_at timestamptz not null default timezone('utc', now())
      );
    `);
  }

  async ensureWaitlistTable() {
    await this.query(`
      create table if not exists ${WAITLIST_TABLE} (
        waitlist_id text primary key,
        full_name text not null,
        phone_number text not null unique,
        email text not null unique,
        city text not null,
        intent text not null,
        created_at timestamptz not null
      );

      create index if not exists idx_${WAITLIST_TABLE}_created_at
        on ${WAITLIST_TABLE} (created_at desc);
    `);
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<QueryResult<T>> {
    try {
      return await this.pool.query<T>(text, values);
    } catch (error) {
      this.logger.error("Database query failed.", error instanceof Error ? error.stack : undefined);
      throw error;
    }
  }

  async withClient<T>(callback: (client: PoolClient) => Promise<T>) {
    const client = await this.pool.connect();

    try {
      return await callback(client);
    } finally {
      client.release();
    }
  }
}

export { PLATFORM_STATE_TABLE, WAITLIST_TABLE };
