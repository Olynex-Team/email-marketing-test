import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { TrackingService } from './tracking.service';
import {
  queryTrackingEventsSchema,
  type QueryTrackingEventsDto,
} from './dto/tracking.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('tracking')
@UseGuards(AuthGuard, WorkspaceGuard)
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  /**
   * List and filter tracking events across the account.
   */
  @Get('events')
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryTrackingEventsSchema))
    query: QueryTrackingEventsDto,
  ) {
    return this.trackingService.findAll(accountId, query);
  }

  /**
   * Get a single tracking event by ID.
   */
  @Get('events/:id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.trackingService.findById(accountId, id);
  }

  /**
   * Get all tracking events for a specific campaign.
   */
  @Get('campaigns/:campaignId')
  findByCampaign(
    @CurrentWorkspaceId() accountId: string,
    @Param('campaignId') campaignId: string,
    @Query(new ZodValidationPipe(queryTrackingEventsSchema))
    query: QueryTrackingEventsDto,
  ) {
    return this.trackingService.findByCampaign(accountId, campaignId, query);
  }

  /**
   * Get chronological event timeline for a campaign recipient.
   */
  @Get('recipients/:recipientId')
  findByRecipient(
    @CurrentWorkspaceId() accountId: string,
    @Param('recipientId') recipientId: string,
  ) {
    return this.trackingService.findByRecipient(accountId, recipientId);
  }

  /**
   * Get complete lifecycle tracking history for a contact.
   */
  @Get('contacts/:contactId')
  findByContact(
    @CurrentWorkspaceId() accountId: string,
    @Param('contactId') contactId: string,
    @Query(new ZodValidationPipe(queryTrackingEventsSchema))
    query: QueryTrackingEventsDto,
  ) {
    return this.trackingService.findByContact(accountId, contactId, query);
  }
}
