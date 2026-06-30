import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import appConfig from "./common/config/app.config";
import { PlatformDataModule } from "./common/platform/platform-data.module";
import { AdminModule } from "./modules/admin/admin.module";
import { AiModule } from "./modules/ai/ai.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ChatModule } from "./modules/chat/chat.module";
import { MatchingModule } from "./modules/matching/matching.module";
import { ModerationModule } from "./modules/moderation/moderation.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { ProfilesModule } from "./modules/profiles/profiles.module";
import { ReportsModule } from "./modules/reports/reports.module";
import { UsersModule } from "./modules/users/users.module";
import { VerificationModule } from "./modules/verification/verification.module";
import { WaitlistModule } from "./modules/waitlist/waitlist.module";
import { SystemModule } from "./system/system.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env"],
      load: [appConfig],
    }),
    PlatformDataModule,
    SystemModule,
    AuthModule,
    UsersModule,
    ProfilesModule,
    VerificationModule,
    MatchingModule,
    ChatModule,
    ReportsModule,
    ModerationModule,
    NotificationsModule,
    AnalyticsModule,
    AdminModule,
    AiModule,
    WaitlistModule,
  ],
})
export class AppModule {}
