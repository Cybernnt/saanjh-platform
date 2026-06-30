import { Body, Controller, Get, Post } from "@nestjs/common";
import { CreateWaitlistEntryDto } from "./dto/create-waitlist-entry.dto";
import { WaitlistService } from "./waitlist.service";

@Controller("waitlist")
export class WaitlistController {
  constructor(private readonly waitlistService: WaitlistService) {}

  @Get("stats")
  getStats() {
    return this.waitlistService.getStats();
  }

  @Post()
  create(@Body() payload: CreateWaitlistEntryDto) {
    return this.waitlistService.create(payload);
  }
}
