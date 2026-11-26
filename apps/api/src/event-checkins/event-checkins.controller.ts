import { Body, Controller, ForbiddenException, Get, Inject, Param, Post } from "@nestjs/common";
import { ApiConflictResponse, ApiNotFoundResponse, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import { SubmitCheckinDto } from "@meeting-system/contracts";
import { ServiceOnly } from "../common/decorators/service-only.decorator.js";
import { ServiceOrDashboard } from "../common/decorators/service-or-dashboard.decorator.js";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import type { JwtPayload } from "../auth/jwt-payload.js";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe.js";
import {
  ApiContractBody,
  ApiContractResponse,
  ApiContractValidationResponse,
} from "../openapi/api-contract.decorator.js";
import { EventCheckinsService } from "./event-checkins.service.js";

@ApiTags("event-checkins")
@ApiContractValidationResponse()
@Controller("meetings")
export class EventCheckinsController {
  constructor(@Inject(EventCheckinsService) private readonly eventCheckinsService: EventCheckinsService) {}

  // Only the bot sees who clicked the button, so only the bot may record a check-in.
  @Post(":id/checkins")
  @ServiceOnly()
  @ApiOperation({
    summary: "Record an event check-in",
    description:
      "One entry per Discord user: a second submit edits it. An email already used by a different Discord user " +
      "in the same event is a 409. Emails are compared trimmed and case-insensitively.",
  })
  @ApiParam({ name: "id", description: "Event meeting id" })
  @ApiContractBody("SubmitCheckinDto")
  @ApiContractResponse(201, "EventCheckin")
  @ApiNotFoundResponse({ description: "Event meeting not found" })
  @ApiConflictResponse({ description: "The event has ended, or the email belongs to another Discord account" })
  submit(@Param("id") id: string, @Body(new ZodValidationPipe(SubmitCheckinDto)) dto: SubmitCheckinDto) {
    return this.eventCheckinsService.submit(id, dto);
  }

  @Get(":id/checkins")
  @ServiceOrDashboard()
  @ApiOperation({ summary: "List an event's check-ins", description: "Oldest first. Managers only: the roster holds email addresses." })
  @ApiParam({ name: "id", description: "Event meeting id" })
  @ApiContractResponse(200, "EventCheckin", { isArray: true })
  @ApiNotFoundResponse({ description: "Event meeting not found" })
  list(@Param("id") id: string, @CurrentUser() user: JwtPayload | undefined) {
    if (user && user.canManage !== true) {
      throw new ForbiddenException("Only managers can see who checked in to an event.");
    }
    return this.eventCheckinsService.list(id);
  }
}
